import { describe, expect, it } from "vitest";
import { RECOMMENDED_RULES, type Availability } from "./availability";
import { nextBookableStart } from "./bookable-slot";
import { makeRange, toMinute, type TimeRange } from "./time";
import { makeSpan } from "./unavailable-span";
import { toIsoDate } from "./zoned-time";

const range = (start: number, end: number): TimeRange => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

const weekdaysOnly: Availability = {
  timeZone: "Asia/Kolkata",
  weekly: {
    mon: { enabled: true, ranges: [range(600, 780)] },
    tue: { enabled: true, ranges: [range(600, 780)] },
    wed: { enabled: true, ranges: [range(600, 630), range(900, 1080)] },
    thu: { enabled: true, ranges: [range(600, 780)] },
    fri: { enabled: true, ranges: [range(600, 780)] },
    sat: { enabled: false },
    sun: { enabled: false },
  },
  unavailable: [],
  rules: RECOMMENDED_RULES,
};

/** Monday 12 Oct 2026, 10:00 IST. */
const mondayMorning = new Date("2026-10-12T04:30:00Z");

describe("nextBookableStart", () => {
  it("waits out the notice period, then takes the first slot in the hours", () => {
    expect(nextBookableStart({ availability: weekdaysOnly, now: mondayMorning, minutes: 30 })).toEqual(
      new Date("2026-10-13T04:30:00Z"),
    );
  });

  it("skips a block too short for the call", () => {
    const afterTuesday = new Date("2026-10-13T08:00:00Z");
    expect(nextBookableStart({ availability: weekdaysOnly, now: afterTuesday, minutes: 60 })).toEqual(
      new Date("2026-10-14T09:30:00Z"),
    );
  });

  it("skips days off and unavailable days", () => {
    const blocked = makeSpan({ from: toIsoDate("2026-10-13"), to: toIsoDate("2026-10-16"), note: "" });
    if (!blocked.ok) throw new Error(blocked.reason);
    const availability = { ...weekdaysOnly, unavailable: [blocked.span] };
    expect(nextBookableStart({ availability, now: mondayMorning, minutes: 30 })).toEqual(new Date("2026-10-19T04:30:00Z"));
  });

  it("gives up beyond the booking window", () => {
    const closed = { ...weekdaysOnly, weekly: { ...weekdaysOnly.weekly, mon: { enabled: false }, tue: { enabled: false }, wed: { enabled: false }, thu: { enabled: false }, fri: { enabled: false } } } satisfies Availability;
    expect(nextBookableStart({ availability: closed, now: mondayMorning, minutes: 15 })).toBeNull();
  });
});
