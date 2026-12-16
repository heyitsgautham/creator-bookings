import type { AvailabilityJson } from "@/domain/availability-schema";
import { RECOMMENDED_RULES } from "@/domain/availability";
import { CALL_KINDS, CALL_LENGTHS, type CallKind, type CallLength } from "@/domain/call";
import { toMinute } from "@/domain/time";
import { addDays, atLocalTime, localDateOf } from "@/domain/zoned-time";
import type { call } from "../db/schema";

/** The seeded call that the demo states move. */
export const NEXT_CALL_SEED_KEY = "kabir";

type CallSeed = Omit<typeof call.$inferInsert, "creatorId" | "id">;
export type SeedPlan = {
  calls: CallSeed[];
  availability: AvailabilityJson;
  pricing: { kind: CallKind; minutes: CallLength; priceRupees: number }[];
};

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

const PRICES: Record<CallKind, Record<CallLength, number>> = {
  video: { 15: 900, 30: 1500, 45: 2000, 60: 2500 },
  voice: { 15: 800, 30: 1200, 45: 1600, 60: 2000 },
};

/**
 * Everything a new creator starts with, placed relative to sign-up so the first Bookings visit matches C1:
 * Kabir's call 2h 15m ahead, Priya's request answerable for 22h and Rohan's for 40h.
 */
export function seedPlan(input: { now: Date; timeZone: string }): SeedPlan {
  const { now, timeZone } = input;
  const today = localDateOf(now, timeZone);
  const at = (days: number, hour: number, minute = 0) =>
    atLocalTime({ date: addDays(today, days), minute: toMinute(hour * 60 + minute), timeZone });
  const ago = (ms: number) => new Date(now.getTime() - ms);

  const calls: CallSeed[] = [
    {
      seedKey: "priya",
      status: "requested",
      fanName: "Priya Sharma",
      fanHandle: "priya.wellness",
      fanBookedBefore: 0,
      fanSince: ago(4 * 30 * DAY),
      fanAvatarUrl: "/fans/priya.png",
      fanPronoun: "her",
      kind: "video",
      minutes: 30,
      priceRupees: PRICES.video[30],
      startsAt: at(3, 16),
      requestedAt: ago(26 * HOUR),
      note: "Excited to chat about my wellness routine — first time booking! I’d love tips on building a morning habit.",
      competingRequests: 1,
    },
    {
      seedKey: "rohan",
      status: "requested",
      fanName: "Rohan Mehta",
      fanHandle: "rohan.lifts",
      fanBookedBefore: 2,
      fanSince: ago(9 * 30 * DAY),
      fanAvatarUrl: "/fans/rohan.png",
      fanPronoun: "his",
      kind: "voice",
      minutes: 15,
      priceRupees: PRICES.voice[15],
      startsAt: at(4, 11),
      requestedAt: ago(8 * HOUR),
      note: "Quick fitness Q&A, following up on your last reel.",
      competingRequests: 0,
    },
    {
      seedKey: NEXT_CALL_SEED_KEY,
      status: "upcoming",
      fanName: "Kabir Singh",
      fanHandle: "kabir.singh",
      fanBookedBefore: 1,
      fanSince: ago(6 * 30 * DAY),
      fanAvatarUrl: "/fans/kabir.png",
      fanPronoun: "his",
      kind: "video",
      minutes: 30,
      priceRupees: PRICES.video[30],
      startsAt: new Date(now.getTime() + 2.25 * HOUR),
      requestedAt: ago(2 * DAY),
    },
    {
      seedKey: "ananya",
      status: "upcoming",
      fanName: "Ananya Rao",
      fanHandle: "ananya.reads",
      fanBookedBefore: 0,
      fanSince: ago(2 * 30 * DAY),
      fanAvatarUrl: "/fans/ananya.png",
      fanPronoun: "her",
      kind: "voice",
      minutes: 15,
      priceRupees: PRICES.voice[15],
      startsAt: at(2, 18),
      requestedAt: ago(DAY),
    },
    {
      seedKey: "meera",
      status: "upcoming",
      fanName: "Meera Iyer",
      fanHandle: "meera.iyer",
      fanBookedBefore: 3,
      fanSince: ago(11 * 30 * DAY),
      fanAvatarUrl: "/fans/meera.png",
      fanPronoun: "her",
      kind: "video",
      minutes: 30,
      priceRupees: PRICES.video[30],
      startsAt: at(5, 12),
      requestedAt: ago(3 * DAY),
    },
    {
      seedKey: "arjun",
      status: "upcoming",
      fanName: "Arjun Nair",
      fanHandle: "arjun.codes",
      fanBookedBefore: 0,
      fanSince: ago(3 * 30 * DAY),
      fanAvatarUrl: null,
      fanPronoun: "his",
      kind: "video",
      minutes: 30,
      priceRupees: PRICES.video[30],
      startsAt: at(-3, 17),
      requestedAt: ago(6 * DAY),
    },
    {
      seedKey: "sana",
      status: "upcoming",
      fanName: "Sana Qureshi",
      fanHandle: "sana.sketches",
      fanBookedBefore: 1,
      fanSince: ago(7 * 30 * DAY),
      fanAvatarUrl: null,
      fanPronoun: "her",
      kind: "voice",
      minutes: 15,
      priceRupees: PRICES.voice[15],
      startsAt: at(-6, 11, 30),
      requestedAt: ago(9 * DAY),
    },
  ];

  type RangeJson = { start: number; end: number };
  const toRange = ([start, end]: [number, number]): RangeJson => ({ start: start * 60, end: end * 60 });
  const hours = (
    first: [number, number],
    ...rest: [number, number][]
  ): { enabled: true; ranges: [RangeJson, ...RangeJson[]] } => ({
    enabled: true,
    ranges: [toRange(first), ...rest.map(toRange)],
  });

  return {
    calls,
    availability: {
      timeZone,
      weekly: {
        mon: hours([10, 13], [15, 18]),
        tue: hours([10, 13], [14, 18]),
        wed: hours([10, 18]),
        thu: hours([11, 13], [14, 18]),
        fri: hours([10, 16]),
        sat: hours([11, 14]),
        sun: { enabled: false },
      },
      unavailable: [{ from: addDays(today, 10), to: addDays(today, 13), note: "Travelling" }],
      rules: { ...RECOMMENDED_RULES },
    },
    pricing: CALL_KINDS.flatMap((kind) =>
      CALL_LENGTHS.map((minutes) => ({ kind, minutes, priceRupees: PRICES[kind][minutes] })),
    ),
  };
}
