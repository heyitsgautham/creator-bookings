import { describe, expect, it } from "vitest";
import { RECOMMENDED_RULES, type Availability } from "./availability";
import { availabilityProblem, canonicalAvailability } from "./availability-invariants";
import { makeRange, toMinute, type TimeRange } from "./time";
import { makeSpan, type UnavailableSpan } from "./unavailable-span";
import { toIsoDate } from "./zoned-time";

const range = (start: number, end: number): TimeRange => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

const span = (from: string, to: string): UnavailableSpan => {
  const result = makeSpan({ from: toIsoDate(from), to: toIsoDate(to), note: "" });
  if (!result.ok) throw new Error(result.reason);
  return result.span;
};

const off = { enabled: false } as const;
const base: Availability = {
  timeZone: "Asia/Kolkata",
  weekly: { mon: off, tue: off, wed: off, thu: off, fri: off, sat: off, sun: off },
  unavailable: [],
  rules: RECOMMENDED_RULES,
};

describe("availabilityProblem", () => {
  it("accepts separate blocks and separate days off", () => {
    const fine: Availability = {
      ...base,
      weekly: { ...base.weekly, mon: { enabled: true, ranges: [range(600, 780), range(840, 1080)] } },
      unavailable: [span("2026-10-01", "2026-10-02"), span("2026-10-05", "2026-10-05")],
    };
    expect(availabilityProblem(fine)).toBeNull();
  });

  it("names blocks that overlap or touch on one day", () => {
    const touching: Availability = {
      ...base,
      weekly: { ...base.weekly, tue: { enabled: true, ranges: [range(600, 780), range(780, 900)] } },
    };
    expect(availabilityProblem(touching)).toBe("Hours on tue overlap");
  });

  it("names days off that overlap", () => {
    const overlapping: Availability = { ...base, unavailable: [span("2026-10-01", "2026-10-05"), span("2026-10-05", "2026-10-06")] };
    expect(availabilityProblem(overlapping)).toBe("Unavailable days overlap");
  });
});

describe("canonicalAvailability", () => {
  it("orders blocks and days off by start", () => {
    const shuffled: Availability = {
      ...base,
      weekly: { ...base.weekly, mon: { enabled: true, ranges: [range(840, 1080), range(600, 780)] } },
      unavailable: [span("2026-10-05", "2026-10-05"), span("2026-10-01", "2026-10-02")],
    };
    const sorted = canonicalAvailability(shuffled);
    expect(sorted.weekly.mon).toEqual({ enabled: true, ranges: [range(600, 780), range(840, 1080)] });
    expect(sorted.unavailable.map((item) => item.from)).toEqual(["2026-10-01", "2026-10-05"]);
  });
});
