import "server-only";
import { and, eq, gte, inArray } from "drizzle-orm";
import { activeUpcoming, refundTotal } from "@/domain/booking-board";
import { respondByFor, type DeclineReason } from "@/domain/call";
import type { CallId, CreatorId } from "@/domain/ids";
import type { Rupees } from "@/domain/money";
import { db } from "../db/client";
import { call } from "../db/schema";
import { callFromRow } from "./call-row";

/*
 * The creator's answers to requests and calls. Each one names the call by id and the creator by session, and
 * changes a row only while it is still in the state the answer expects, so a double click or a stale tab
 * can never apply an answer twice or touch another creator's call.
 */

/** "Undo" on the decline toast stays honoured this long after the decline, even if the toast was held open. */
const UNDO_DECLINE_MS = 2 * 60_000;

/** Why an answer to a request was refused: it is gone (answered elsewhere, or not this creator's) or expired. */
export type Refusal = { ok: false; reason: "not-found" | "expired" };
export type AcceptResult = { ok: true; fanName: string } | Refusal;
export type DeclineResult = { ok: true; fanName: string; refund: Rupees } | Refusal;
export type UndoResult = { ok: true } | { ok: false; reason: "too-late" };
export type CancelAllResult = { cancelled: number; refunded: Rupees };

function ownCall(creatorId: CreatorId, callId: CallId) {
  return and(eq(call.id, callId), eq(call.creatorId, creatorId));
}

async function openRequest(input: { creatorId: CreatorId; callId: CallId; now: Date }) {
  const [row] = await db.select().from(call).where(and(ownCall(input.creatorId, input.callId), eq(call.status, "requested")));
  if (!row) return { ok: false, reason: "not-found" } as const;
  if (respondByFor(row).getTime() <= input.now.getTime()) return { ok: false, reason: "expired" } as const;
  return { ok: true, row } as const;
}

/** "Accept": the request becomes a booked call. */
export async function acceptRequest(input: { creatorId: CreatorId; callId: CallId; now: Date }): Promise<AcceptResult> {
  const found = await openRequest(input);
  if (!found.ok) return found;
  const updated = await db
    .update(call)
    .set({ status: "upcoming" })
    .where(and(ownCall(input.creatorId, input.callId), eq(call.status, "requested")))
    .returning({ fanName: call.fanName });
  return updated[0] ? { ok: true, fanName: updated[0].fanName } : { ok: false, reason: "not-found" };
}

export type DeclineInput = {
  creatorId: CreatorId;
  callId: CallId;
  reason: DeclineReason;
  note: string;
  sendBookingLink: boolean;
  now: Date;
};

/** "Decline request": stores the answer and refunds the fan's payment in the same write. */
export async function declineRequest(input: DeclineInput): Promise<DeclineResult> {
  const found = await openRequest(input);
  if (!found.ok) return found;
  const updated = await db
    .update(call)
    .set({
      status: "declined",
      declineReason: input.reason,
      declineNote: input.note,
      sendBookingLink: input.sendBookingLink,
      refundedAt: input.now,
    })
    .where(and(ownCall(input.creatorId, input.callId), eq(call.status, "requested")))
    .returning();
  const row = updated[0];
  if (!row) return { ok: false, reason: "not-found" };
  return { ok: true, fanName: row.fanName, refund: callFromRow(row).price };
}

/** "Undo" on the decline toast: the request comes back exactly as it was, its refund reversed. */
export async function undoDecline(input: { creatorId: CreatorId; callId: CallId; now: Date }): Promise<UndoResult> {
  const updated = await db
    .update(call)
    .set({ status: "requested", declineReason: null, declineNote: null, sendBookingLink: null, refundedAt: null })
    .where(
      and(
        ownCall(input.creatorId, input.callId),
        eq(call.status, "declined"),
        gte(call.refundedAt, new Date(input.now.getTime() - UNDO_DECLINE_MS)),
      ),
    )
    .returning({ id: call.id });
  return updated.length > 0 ? { ok: true } : { ok: false, reason: "too-late" };
}

/** "Cancel all upcoming calls": every booked call that has not ended is cancelled and refunded. */
export async function cancelAllUpcoming(input: { creatorId: CreatorId; now: Date }): Promise<CancelAllResult> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(call)
      .where(and(eq(call.creatorId, input.creatorId), eq(call.status, "upcoming")))
      .for("update");
    const active = activeUpcoming(rows.map(callFromRow), input.now);
    if (active.length === 0) return { cancelled: 0, refunded: refundTotal([]) };
    await tx
      .update(call)
      .set({ status: "cancelled", refundedAt: input.now })
      .where(
        and(
          eq(call.creatorId, input.creatorId),
          eq(call.status, "upcoming"),
          inArray(
            call.id,
            active.map((upcoming) => upcoming.id),
          ),
        ),
      );
    return { cancelled: active.length, refunded: refundTotal(active) };
  });
}
