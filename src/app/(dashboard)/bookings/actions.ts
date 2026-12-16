"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { DECLINE_NOTE_MAX, DECLINE_REASONS } from "@/domain/call";
import { parseCallId } from "@/domain/ids";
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
 * creator's calls, then refreshes the page so the server's lists replace the optimistic ones.
 */

const callId = z.string().transform((value, context) => {
  const id = parseCallId(value);
  if (id === null) {
    context.addIssue({ code: "custom", message: "Unknown call" });
    return z.NEVER;
  }
  return id;
});

const callInput = z.object({ callId });

const declineInput = z.object({
  callId,
  reason: z.enum(DECLINE_REASONS),
  note: z.string().trim().max(DECLINE_NOTE_MAX),
  sendBookingLink: z.boolean(),
});

export async function acceptRequestAction(input: z.input<typeof callInput>): Promise<AcceptResult> {
  const { callId } = callInput.parse(input);
  const creatorId = await requireCreator();
  const result = await acceptRequest({ creatorId, callId, now: new Date() });
  refresh();
  return result;
}

export async function declineRequestAction(input: z.input<typeof declineInput>): Promise<DeclineResult> {
  const parsed = declineInput.parse(input);
  const creatorId = await requireCreator();
  const result = await declineRequest({ ...parsed, creatorId, now: new Date() });
  refresh();
  return result;
}

export async function undoDeclineAction(input: z.input<typeof callInput>): Promise<UndoResult> {
  const { callId } = callInput.parse(input);
  const creatorId = await requireCreator();
  const result = await undoDecline({ creatorId, callId, now: new Date() });
  refresh();
  return result;
}

export async function cancelAllUpcomingAction(): Promise<CancelAllResult> {
  const creatorId = await requireCreator();
  const result = await cancelAllUpcoming({ creatorId, now: new Date() });
  refresh();
  return result;
}
