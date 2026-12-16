import { describe, expect, it } from "vitest";
import { makeRange, toMinute, type TimeRange } from "./time";
import { copyHours, daysMatching, type WeeklyHours } from "./weekly-hours";

const range = (start: number, end: number): TimeRange => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

const weekly: WeeklyHours = {
  mon: { enabled: true, ranges: [range(600, 780), range(900, 1080)] },
  tue: { enabled: true, ranges: [range(600, 780), range(840, 1080)] },
  wed: { enabled: true, ranges: [range(600, 1080)] },
  thu: { enabled: true, ranges: [range(660, 780), range(840, 1080)] },
  fri: { enabled: true, ranges: [range(600, 960)] },
  sat: { enabled: true, ranges: [range(660, 840)] },
  sun: { enabled: false },
};

describe("copyHours", () => {
  it("copies one day's ranges onto the chosen days", () => {
    const copied = copyHours({ weekly, from: "mon", to: ["tue", "wed"] });
    expect(copied.tue).toEqual(weekly.mon);
    expect(copied.wed).toEqual(weekly.mon);
    expect(copied.thu).toEqual(weekly.thu);
  });

  it("turns on a day that was off", () => {
    expect(copyHours({ weekly, from: "mon", to: ["sun"] }).sun).toEqual(weekly.mon);
  });

  it("leaves the source day alone when it is listed as a target", () => {
    expect(copyHours({ weekly, from: "mon", to: ["mon"] })).toEqual(weekly);
  });
});

describe("daysMatching", () => {
  it("finds no matches before copying", () => {
    expect(daysMatching({ weekly, from: "mon" })).toEqual([]);
  });

  it("finds the days that already have the same hours", () => {
    const copied = copyHours({ weekly, from: "mon", to: ["tue", "thu", "fri"] });
    expect(daysMatching({ weekly: copied, from: "mon" })).toEqual(["tue", "thu", "fri"]);
  });

  it("matches days that are both off", () => {
    const offTwice: WeeklyHours = { ...weekly, sat: { enabled: false } };
    expect(daysMatching({ weekly: offTwice, from: "sun" })).toEqual(["sat"]);
  });
});
