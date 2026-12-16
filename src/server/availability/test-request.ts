import "server-only";
import { and, count, eq, isNull } from "drizzle-orm";
import { nextBookableStart } from "@/domain/bookable-slot";
import type { CallKind, CallLength, FanPronoun } from "@/domain/call";
import type { CreatorId } from "@/domain/ids";
import type { Rupees } from "@/domain/money";
import { db } from "../db/client";
import { call } from "../db/schema";
import { priceFor } from "./pricing-store";
import { getAvailabilityState } from "./store";

/** Demo fans for test requests, taken in turn so a few tests read as different people. */
const TEST_FANS: readonly { name: string; handle: string; pronoun: FanPronoun }[] = [
  { name: "Isha Verma", handle: "isha.verma", pronoun: "her" },
  { name: "Dev Malhotra", handle: "dev.makes", pronoun: "his" },
  { name: "Tara Menon", handle: "tara.menon", pronoun: "her" },
  { name: "Neil D’Souza", handle: "neil.dsouza", pronoun: "his" },
];

/** A request needs time to be answered: it expires 2h before the call, so it never starts sooner than this. */
const MIN_LEAD_HOURS = 3;

export type TestRequestResult =
  | { ok: true; fanName: string; price: Rupees; startsAt: Date }
  | { ok: false; reason: "no-open-slot" };

/**
 * Books a request from a demo fan into the creator's own Bookings, as a fan would: in the first open slot of
 * their hours, at their saved price for that kind and length. This is how a reviewer sees saved prices reach
 * new requests, since fans have no screens of their own.
 */
export async function sendTestRequest(input: {
  creatorId: CreatorId;
  kind: CallKind;
  minutes: CallLength;
  now: Date;
}): Promise<TestRequestResult> {
  const { creatorId, kind, minutes, now } = input;
  const state = await getAvailabilityState({ creatorId, now });
  const hours = state.kind === "saved" ? state.availability : state.starter;
  const startsAt = nextBookableStart({
    availability: { ...hours, rules: { ...hours.rules, noticeHours: Math.max(hours.rules.noticeHours, MIN_LEAD_HOURS) } },
    now,
    minutes,
  });
  if (startsAt === null) return { ok: false, reason: "no-open-slot" };

  const price = await priceFor({ creatorId, kind, minutes });
  const [sent] = await db
    .select({ total: count() })
    .from(call)
    .where(and(eq(call.creatorId, creatorId), isNull(call.seedKey)));
  const fan = TEST_FANS[(sent?.total ?? 0) % TEST_FANS.length];

  await db.insert(call).values({
    creatorId,
    status: "requested",
    fanName: fan.name,
    fanHandle: fan.handle,
    fanPronoun: fan.pronoun,
    fanBookedBefore: 0,
    fanSince: now,
    fanAvatarUrl: null,
    kind,
    minutes,
    priceRupees: price,
    startsAt,
    requestedAt: now,
    note: "This is a test request you sent from Pricing, at your saved price.",
    competingRequests: 0,
  });
  return { ok: true, fanName: fan.name, price, startsAt };
}
