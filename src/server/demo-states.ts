import "server-only";
import { and, eq } from "drizzle-orm";
import { demoCallStart, type DemoState } from "@/domain/demo-state";
import type { CreatorId } from "@/domain/ids";
import { db } from "./db/client";
import { call } from "./db/schema";
import { NEXT_CALL_SEED_KEY } from "./seed/plan";

/**
 * Moves the creator's own seeded Kabir call to a demo clock state, booking it again if it was cancelled.
 * Touches no other call and no other creator.
 */
export async function moveNextCall(input: { creatorId: CreatorId; state: DemoState; now: Date }): Promise<void> {
  await db
    .update(call)
    .set({ status: "upcoming", refundedAt: null, startsAt: demoCallStart(input.state, input.now) })
    .where(and(eq(call.creatorId, input.creatorId), eq(call.seedKey, NEXT_CALL_SEED_KEY)));
}
