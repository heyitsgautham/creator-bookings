import "server-only";
import { and, eq, gt, inArray } from "drizzle-orm";
import { activeUpcoming } from "@/domain/booking-board";
import type { Call, CallStatus, UpcomingCall } from "@/domain/call";
import type { CreatorId } from "@/domain/ids";
import { db } from "../db/client";
import { availability, call } from "../db/schema";
import { callFromRow } from "./call-row";

/** The longest call, so a query for calls that may still be running looks back this far. */
const LONGEST_CALL_MS = 60 * 60_000;

export type BookingsSetup = { kind: "first-time" } | { kind: "ready"; bookAheadDays: number };

/** No availability row means the creator never set up bookings, which shows the C0 intro. */
export async function getBookingsSetup(creatorId: CreatorId): Promise<BookingsSetup> {
  const [row] = await db
    .select({ bookAheadDays: availability.bookAheadDays })
    .from(availability)
    .where(eq(availability.creatorId, creatorId))
    .limit(1);
  return row === undefined ? { kind: "first-time" } : { kind: "ready", bookAheadDays: row.bookAheadDays };
}

/** The creator's own calls, optionally only some statuses. */
export async function listCalls(input: { creatorId: CreatorId; statuses: readonly CallStatus[] }): Promise<Call[]> {
  const rows = await db
    .select()
    .from(call)
    .where(and(eq(call.creatorId, input.creatorId), inArray(call.status, [...input.statuses])));
  return rows.map(callFromRow);
}

/** The creator's booked calls that have not ended, in start order. The first is the next call. */
export async function getActiveUpcoming(creatorId: CreatorId, now: Date): Promise<UpcomingCall[]> {
  const rows = await db
    .select()
    .from(call)
    .where(
      and(
        eq(call.creatorId, creatorId),
        eq(call.status, "upcoming"),
        gt(call.startsAt, new Date(now.getTime() - LONGEST_CALL_MS)),
      ),
    );
  return activeUpcoming(rows.map(callFromRow), now);
}
