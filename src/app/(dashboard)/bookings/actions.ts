"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { DECLINE_NOTE_MAX, DECLINE_REASONS } from "@/domain/call";
import { callIdSchema } from "@/domain/ids";
import {
  acceptRequest,
  cancelAllUpcoming,
  declineRequest,
  undoDecline,
  type AcceptResult,
  type CancelAllResult,
  type DeclineResult,
  type UndoResult,
} from "@/server/bookings/respond";
import { requireCreator } from "@/server/session";

/*
 * The Bookings page's answers. Each parses its input, takes the creator from the session, changes only that
 * creator's calls, then refreshes the page so the server's lists replace the optimistic ones. Input that does
 * not parse, which only a tampered request can send, gets a typed refusal rather than a server error.
 */

/** The answer to input that failed to parse, such as a call id that is not a uuid. */
export type InvalidInput = { ok: false; reason: "invalid" };
const INVALID: InvalidInput = { ok: false, reason: "invalid" };

const callInput = z.object({ callId: callIdSchema });

const declineInput = z.object({
  callId: callIdSchema,
  reason: z.enum(DECLINE_REASONS),
  note: z.string().trim().max(DECLINE_NOTE_MAX),
  sendBookingLink: z.boolean(),
});

export async function acceptRequestAction(input: z.input<typeof callInput>): Promise<AcceptResult | InvalidInput> {
  const parsed = callInput.safeParse(input);
  if (!parsed.success) return INVALID;
  const creatorId = await requireCreator();
  const result = await acceptRequest({ creatorId, callId: parsed.data.callId, now: new Date() });
  refresh();
  return result;
}

export async function declineRequestAction(input: z.input<typeof declineInput>): Promise<DeclineResult | InvalidInput> {
  const parsed = declineInput.safeParse(input);
  if (!parsed.success) return INVALID;
  const creatorId = await requireCreator();
  const result = await declineRequest({ ...parsed.data, creatorId, now: new Date() });
  refresh();
  return result;
}

export async function undoDeclineAction(input: z.input<typeof callInput>): Promise<UndoResult | InvalidInput> {
  const parsed = callInput.safeParse(input);
  if (!parsed.success) return INVALID;
  const creatorId = await requireCreator();
  const result = await undoDecline({ creatorId, callId: parsed.data.callId, now: new Date() });
  refresh();
  return result;
}

export async function cancelAllUpcomingAction(): Promise<CancelAllResult> {
  const creatorId = await requireCreator();
  const result = await cancelAllUpcoming({ creatorId, now: new Date() });
  refresh();
  return result;
}
