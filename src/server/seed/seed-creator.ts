import "server-only";
import { DEFAULT_TIME_ZONE } from "@/domain/availability";
import type { CreatorId } from "@/domain/ids";
import { db } from "../db/client";
import { call, pricing } from "../db/schema";
import { seedPlan } from "./plan";

/**
 * Gives a new creator their seeded requests, calls and prices in one transaction. Safe to run twice.
 * Hours are deliberately not written: no availability row means "never set up", which shows the C0 intro.
 * The editor starts from `seedPlan(...).availability` and the first save creates the row.
 */
export async function seedCreator(input: { creatorId: CreatorId; now: Date }): Promise<void> {
  const plan = seedPlan({ now: input.now, timeZone: DEFAULT_TIME_ZONE });
  const { creatorId } = input;

  await db.transaction(async (tx) => {
    await tx
      .insert(call)
      .values(plan.calls.map((row) => ({ ...row, creatorId })))
      .onConflictDoNothing({ target: [call.creatorId, call.seedKey] });
    await tx
      .insert(pricing)
      .values(plan.pricing.map((row) => ({ ...row, creatorId })))
      .onConflictDoNothing();
  });
}
