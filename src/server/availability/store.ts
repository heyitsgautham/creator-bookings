import "server-only";
import { eq, sql } from "drizzle-orm";
import type { Availability } from "@/domain/availability";
import { availabilitySchema } from "@/domain/availability-schema";
import { canonicalAvailability } from "@/domain/availability-invariants";
import { DEFAULT_TIME_ZONE } from "@/domain/availability";
import type { CreatorId } from "@/domain/ids";
import { availabilityFromRow, availabilityToRow } from "../availability-codec";
import { db } from "../db/client";
import { availability } from "../db/schema";
import { moveNextCall } from "../demo-states";
import { seedPlan } from "../seed/plan";

/**
 * A creator's hours. No row means they never set up bookings; the editor then starts from the seed plan's
 * hours as an unsaved draft, and the first save creates the row.
 */
export type AvailabilityState = { kind: "saved"; availability: Availability } | { kind: "never-set"; starter: Availability };

export async function getAvailabilityState(input: { creatorId: CreatorId; now: Date }): Promise<AvailabilityState> {
  const [row] = await db.select().from(availability).where(eq(availability.creatorId, input.creatorId)).limit(1);
  if (row) return { kind: "saved", availability: availabilityFromRow(row) };
  const starter = availabilitySchema.parse(seedPlan({ now: input.now, timeZone: DEFAULT_TIME_ZONE }).availability);
  return { kind: "never-set", starter };
}

/**
 * Writes the creator's hours. The first save also moves Kabir's seeded call to 2h 15m ahead, so the Bookings
 * page the creator lands on next reads as C1. Returns the value as stored.
 */
export async function saveAvailability(input: { creatorId: CreatorId; availability: Availability; now: Date }): Promise<Availability> {
  const stored = canonicalAvailability(input.availability);
  const row = availabilityToRow(stored);
  const [result] = await db
    .insert(availability)
    .values({ creatorId: input.creatorId, ...row })
    .onConflictDoUpdate({ target: availability.creatorId, set: { ...row, updatedAt: input.now } })
    .returning({ created: sql<boolean>`(xmax = 0)` });
  if (result?.created) await moveNextCall({ creatorId: input.creatorId, state: "c1", now: input.now });
  return stored;
}
