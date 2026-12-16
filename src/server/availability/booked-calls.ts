import "server-only";
import { and, asc, eq, gte } from "drizzle-orm";
import type { BookedCall } from "@/domain/booked-call";
import type { CreatorId } from "@/domain/ids";
import { db } from "../db/client";
import { call } from "../db/schema";

/** The creator's own confirmed calls that have not started yet, soonest first. */
export async function listBookedCalls(input: { creatorId: CreatorId; now: Date }): Promise<BookedCall[]> {
  return db
    .select({ id: call.id, name: call.fanName, kind: call.kind, startsAt: call.startsAt })
    .from(call)
    .where(and(eq(call.creatorId, input.creatorId), eq(call.status, "upcoming"), gte(call.startsAt, input.now)))
    .orderBy(asc(call.startsAt));
}
