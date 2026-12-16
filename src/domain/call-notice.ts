import * as z from "zod";
import type { UpcomingCall } from "./call";
import { callPhase } from "./call-phase";
import { parseCallId, type CallId } from "./ids";

/*
 * The any-page call card from C51 and C51b. It shows for the next call while its join window is open
 * ("coming-up") and again once it is live ("started"). The creator can snooze the first for five minutes or
 * dismiss either; that memory lives in a cookie, so it survives page changes and reloads in this browser.
 */

export const NOTICE_COOKIE = "call-notice";
export const SNOOZE_MS = 5 * 60_000;

const NOTICE_KINDS = ["coming-up", "started"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export type NoticeMemory = { callId: CallId; snoozedUntil: Date | null; dismissed: NoticeKind | null };

export type CallNotice = { kind: "none" } | { kind: NoticeKind; call: UpcomingCall };

const RANK: Record<NoticeKind, number> = { "coming-up": 0, started: 1 };

function isDismissed(memory: NoticeMemory, kind: NoticeKind): boolean {
  return memory.dismissed !== null && RANK[memory.dismissed] >= RANK[kind];
}

export function callNotice(input: { next: UpcomingCall | null; now: Date; memory: NoticeMemory | null }): CallNotice {
  const { next, now } = input;
  if (next === null) return { kind: "none" };
  const memory = input.memory?.callId === next.id ? input.memory : null;
  const phase = callPhase(next, now);

  switch (phase.kind) {
    case "join-window": {
      const snoozed = memory?.snoozedUntil != null && memory.snoozedUntil.getTime() > now.getTime();
      if (snoozed || (memory !== null && isDismissed(memory, "coming-up"))) return { kind: "none" };
      return { kind: "coming-up", call: next };
    }
    case "live":
      return memory !== null && isDismissed(memory, "started") ? { kind: "none" } : { kind: "started", call: next };
    case "scheduled":
    case "ended":
      return { kind: "none" };
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}

function memoryFor(memory: NoticeMemory | null, callId: CallId): NoticeMemory {
  return memory?.callId === callId ? memory : { callId, snoozedUntil: null, dismissed: null };
}

/** "Remind me in 5 min". */
export function snoozeNotice(memory: NoticeMemory | null, callId: CallId, now: Date): NoticeMemory {
  return { ...memoryFor(memory, callId), snoozedUntil: new Date(now.getTime() + SNOOZE_MS) };
}

/** The ✕, or "Dismiss" on the started card. */
export function dismissNotice(memory: NoticeMemory | null, callId: CallId, kind: NoticeKind): NoticeMemory {
  const current = memoryFor(memory, callId);
  return current.dismissed !== null && RANK[current.dismissed] >= RANK[kind] ? current : { ...current, dismissed: kind };
}

const cookieShape = z.object({
  callId: z.string(),
  snoozedUntil: z.number().int().nonnegative().nullable(),
  dismissed: z.enum(NOTICE_KINDS).nullable(),
});

export function serializeNoticeMemory(memory: NoticeMemory): string {
  return JSON.stringify({
    callId: memory.callId,
    snoozedUntil: memory.snoozedUntil?.getTime() ?? null,
    dismissed: memory.dismissed,
  } satisfies z.input<typeof cookieShape>);
}

/** Reads the cookie value. Anything malformed or tampered with reads as no memory at all. */
export function parseNoticeMemory(raw: string | undefined): NoticeMemory | null {
  if (!raw) return null;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = cookieShape.safeParse(json);
  if (!parsed.success) return null;
  const callId = parseCallId(parsed.data.callId);
  if (callId === null) return null;
  const { snoozedUntil, dismissed } = parsed.data;
  return { callId, snoozedUntil: snoozedUntil === null ? null : new Date(snoozedUntil), dismissed };
}
