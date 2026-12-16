import "server-only";
import { and, eq, gt, gte, inArray, lt, sql } from "drizzle-orm";
import { RECOMMENDED_RULES } from "@/domain/availability";
import { activeUpcoming, refundTotal } from "@/domain/booking-board";
import { callEndsAt, respondByFor, UNDO_DECLINE_MS, type DeclineReason } from "@/domain/call";
import { clashingCall } from "@/domain/call-clash";
import type { CallId, CreatorId } from "@/domain/ids";
import type { Rupees } from "@/domain/money";
import { db, type Db } from "../db/client";
import { availability, call } from "../db/schema";
import { callFromRow } from "./call-row";

/*
 * The creator's answers to requests and calls. Each one names the call by id and the creator by session, and
 * changes a row only while it is still in the state the answer expects, so a double click or a stale tab
 * can never apply an answer twice or touch another creator's call.
 */

/** The longest call, so a booked call that could clash starts at most this long before a request. */
const LONGEST_CALL_MS = 60 * 60_000;
const MINUTE_MS = 60_000;

/** Why an answer to a request was refused: it is gone (answered elsewhere, or not this creator's) or expired. */
export type Refusal = { ok: false; reason: "not-found" | "expired" };
/** The booked call that already holds a request's time, counting the creator's break between calls. */
export type SlotTaken = { ok: false; reason: "slot-taken"; bookedWith: string; bookedAt: Date; breakMinutes: number };
export type AcceptResult = { ok: true; fanName: string } | Refusal | SlotTaken;
export type DeclineResult = { ok: true; fanName: string; refund: Rupees } | Refusal;
export type UndoResult = { ok: true } | { ok: false; reason: "too-late" };
export type CancelAllResult = { cancelled: number; refunded: Rupees };

function ownCall(creatorId: CreatorId, callId: CallId) {
  return and(eq(call.id, callId), eq(call.creatorId, creatorId));
}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function openRequest(input: { creatorId: CreatorId; callId: CallId; now: Date }, reader: Db | Tx = db) {
  const [row] = await reader.select().from(call).where(and(ownCall(input.creatorId, input.callId), eq(call.status, "requested")));
  if (!row) return { ok: false, reason: "not-found" } as const;
  if (respondByFor(row).getTime() <= input.now.getTime()) return { ok: false, reason: "expired" } as const;
  return { ok: true, row } as const;
}

/**
 * Holds this creator's accepts one at a time until the transaction ends. A row lock on booked calls cannot do
 * this alone: two accepts that each see the other's call still "requested" would both pass the clash check.
 */
async function lockCreatorBookings(tx: Tx, creatorId: CreatorId): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`bookings:${creatorId}`}, 0))`);
}

async function breakMinutesOf(tx: Tx, creatorId: CreatorId): Promise<number> {
  const [row] = await tx
    .select({ breakMinutes: availability.breakMinutes })
    .from(availability)
    .where(eq(availability.creatorId, creatorId));
  return row?.breakMinutes ?? RECOMMENDED_RULES.breakMinutes;
}

/**
 * "Accept": the request becomes a booked call, unless its time clashes with a call already booked, counting the
 * creator's break. The check and the write run in one transaction under a per-creator lock, so of two clashing
 * requests accepted at the same moment exactly one gets the slot, as the Figma's "the first one you accept gets
 * the slot" promises.
 */
export async function acceptRequest(input: { creatorId: CreatorId; callId: CallId; now: Date }): Promise<AcceptResult> {
  return db.transaction(async (tx) => {
    await lockCreatorBookings(tx, input.creatorId);
    const found = await openRequest(input, tx);
    if (!found.ok) return found;

    const request = found.row;
    const breakMinutes = await breakMinutesOf(tx, input.creatorId);
    const reach = breakMinutes * MINUTE_MS;
    const nearby = await tx
      .select({ fanName: call.fanName, startsAt: call.startsAt, minutes: call.minutes })
      .from(call)
      .where(
        and(
          eq(call.creatorId, input.creatorId),
          eq(call.status, "upcoming"),
          gt(call.startsAt, new Date(request.startsAt.getTime() - LONGEST_CALL_MS - reach)),
          lt(call.startsAt, new Date(callEndsAt(request).getTime() + reach)),
        ),
      );
    const clash = clashingCall({ request, booked: nearby, breakMinutes });
    if (clash) return { ok: false, reason: "slot-taken", bookedWith: clash.fanName, bookedAt: clash.startsAt, breakMinutes };

    const updated = await tx
      .update(call)
      .set({ status: "upcoming" })
      .where(and(ownCall(input.creatorId, input.callId), eq(call.status, "requested")))
      .returning({ fanName: call.fanName });
    return updated[0] ? { ok: true, fanName: updated[0].fanName } : { ok: false, reason: "not-found" };
  });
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
