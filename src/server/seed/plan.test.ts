import { describe, expect, it } from "vitest";
import { availabilitySchema } from "@/domain/availability-schema";
import { respondByFor } from "@/domain/call";
import { localDateOf } from "@/domain/zoned-time";
import { NEXT_CALL_SEED_KEY, seedPlan } from "./plan";

const IST = "Asia/Kolkata";
const HOUR = 60 * 60_000;
const now = new Date("2026-12-16T08:30:00Z");
const plan = seedPlan({ now, timeZone: IST });
const bySeedKey = (key: string) => {
  const row = plan.calls.find((call) => call.seedKey === key);
  if (!row) throw new Error(`no seeded call ${key}`);
  return row;
};

describe("seedPlan", () => {
  it("puts Kabir's call 2h 15m ahead", () => {
    const kabir = bySeedKey(NEXT_CALL_SEED_KEY);
    expect(kabir.status).toBe("upcoming");
    expect(kabir.startsAt.getTime() - now.getTime()).toBe(2.25 * HOUR);
  });

  it("asks Priya and Rohan to be answered in 22h and 40h", () => {
    expect(respondByFor(bySeedKey("priya")).getTime() - now.getTime()).toBe(22 * HOUR);
    expect(respondByFor(bySeedKey("rohan")).getTime() - now.getTime()).toBe(40 * HOUR);
  });

  it("books Ananya and Meera on later days", () => {
    const today = localDateOf(now, IST);
    expect(localDateOf(bySeedKey("ananya").startsAt, IST) > today).toBe(true);
    expect(localDateOf(bySeedKey("meera").startsAt, IST) > today).toBe(true);
  });

  it("includes calls that already happened", () => {
    expect(plan.calls.filter((call) => call.startsAt < now)).toHaveLength(2);
  });

  it("stores availability in the shape the app reads back", () => {
    expect(availabilitySchema.safeParse(plan.availability).success).toBe(true);
    expect(plan.availability.unavailable).toHaveLength(1);
    expect(plan.availability.rules).toEqual({ breakMinutes: 15, noticeHours: 24, bookAheadDays: 30 });
  });

  it("prices every call type and length", () => {
    expect(plan.pricing).toHaveLength(8);
  });
});
