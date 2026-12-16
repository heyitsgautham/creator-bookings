import "server-only";
import { and, eq } from "drizzle-orm";
import { CALL_KINDS, CALL_LENGTHS, type CallKind, type CallLength } from "@/domain/call";
import type { CreatorId } from "@/domain/ids";
import { toRupees, type Rupees } from "@/domain/money";
import type { PriceTable } from "@/domain/pricing";
import { db } from "../db/client";
import { pricing } from "../db/schema";
import { seedPlan } from "../seed/plan";
import { DEFAULT_TIME_ZONE } from "@/domain/availability";

function seededPrice(kind: CallKind, minutes: CallLength): Rupees {
  const seeded = seedPlan({ now: new Date(), timeZone: DEFAULT_TIME_ZONE }).pricing.find(
    (row) => row.kind === kind && row.minutes === minutes,
  );
  if (!seeded) throw new Error(`The seed plan has no price for ${kind} ${minutes} min`);
  return toRupees(seeded.priceRupees);
}

/** The creator's prices. Every creator is seeded with all eight; a missing one falls back to the seed price. */
export async function getPriceTable(creatorId: CreatorId): Promise<PriceTable> {
  const rows = await db.select().from(pricing).where(eq(pricing.creatorId, creatorId));
  const priceOf = (kind: CallKind, minutes: CallLength) =>
    toRupees(rows.find((row) => row.kind === kind && row.minutes === minutes)?.priceRupees ?? seededPrice(kind, minutes));
  const forKind = (kind: CallKind): Record<CallLength, Rupees> => ({
    15: priceOf(kind, 15),
    30: priceOf(kind, 30),
    45: priceOf(kind, 45),
    60: priceOf(kind, 60),
  });
  return { video: forKind("video"), voice: forKind("voice") };
}

export async function savePriceTable(input: { creatorId: CreatorId; prices: PriceTable; now: Date }): Promise<PriceTable> {
  const rows = CALL_KINDS.flatMap((kind) =>
    CALL_LENGTHS.map((minutes) => ({ creatorId: input.creatorId, kind, minutes, priceRupees: input.prices[kind][minutes] })),
  );
  await db.transaction(async (tx) => {
    for (const row of rows) {
      await tx
        .insert(pricing)
        .values(row)
        .onConflictDoUpdate({
          target: [pricing.creatorId, pricing.kind, pricing.minutes],
          set: { priceRupees: row.priceRupees, updatedAt: input.now },
        });
    }
  });
  return getPriceTable(input.creatorId);
}

/** The saved price for one kind and length, which is what a new request costs. */
export async function priceFor(input: { creatorId: CreatorId; kind: CallKind; minutes: CallLength }): Promise<Rupees> {
  const [row] = await db
    .select({ priceRupees: pricing.priceRupees })
    .from(pricing)
    .where(and(eq(pricing.creatorId, input.creatorId), eq(pricing.kind, input.kind), eq(pricing.minutes, input.minutes)))
    .limit(1);
  return row ? toRupees(row.priceRupees) : seededPrice(input.kind, input.minutes);
}
