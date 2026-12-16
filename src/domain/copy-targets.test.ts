import { describe, expect, it } from "vitest";
import { copyButtonLabel, copyTargets, defaultCopySelection, shortDayList } from "./copy-targets";
import { makeRange, toMinute, type TimeRange } from "./time";
import { copyHours, type WeeklyHours } from "./weekly-hours";

const range = (start: number, end: number): TimeRange => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

/** The seeded week from C5. */
const weekly: WeeklyHours = {
  mon: { enabled: true, ranges: [range(600, 780), range(900, 1080)] },
  tue: { enabled: true, ranges: [range(600, 780), range(840, 1080)] },
  wed: { enabled: true, ranges: [range(600, 1080)] },
  thu: { enabled: true, ranges: [range(660, 780), range(840, 1080)] },
  fri: { enabled: true, ranges: [range(600, 960)] },
  sat: { enabled: true, ranges: [range(660, 840)] },
  sun: { enabled: false },
};

describe("copyTargets", () => {
  it("lists every other day and marks an off day as turning on, as C26 does for Sunday", () => {
    expect(copyTargets({ weekly, from: "mon" })).toEqual([
      { day: "tue", effect: "replaces" },
      { day: "wed", effect: "replaces" },
      { day: "thu", effect: "replaces" },
      { day: "fri", effect: "replaces" },
      { day: "sat", effect: "replaces" },
      { day: "sun", effect: "turns-on" },
    ]);
  });

  it("marks days that already match as the same hours, as C26b does", () => {
    const copied = copyHours({ weekly, from: "mon", to: ["tue", "wed", "thu", "fri"] });
    expect(copyTargets({ weekly: copied, from: "tue" }).map((target) => target.effect)).toEqual([
      "same",
      "same",
      "same",
      "same",
      "replaces",
      "turns-on",
    ]);
  });

  it("marks enabled days as turning off when the source day is off", () => {
    expect(copyTargets({ weekly, from: "sun" })[0]).toEqual({ day: "mon", effect: "turns-off" });
  });
});

describe("defaultCopySelection", () => {
  it("ticks the other weekdays from a weekday, as C26 does from Monday", () => {
    expect(defaultCopySelection({ weekly, from: "mon" })).toEqual(["tue", "wed", "thu", "fri"]);
  });

  it("falls back to the remaining enabled days when every weekday matches, as C26b ticks Saturday", () => {
    const copied = copyHours({ weekly, from: "mon", to: ["tue", "wed", "thu", "fri"] });
    expect(defaultCopySelection({ weekly: copied, from: "tue" })).toEqual(["sat"]);
  });

  it("never ticks a day that would turn on", () => {
    expect(defaultCopySelection({ weekly, from: "sat" })).toEqual(["mon", "tue", "wed", "thu", "fri"]);
  });
});

describe("shortDayList", () => {
  it("joins short names the way C26b writes them", () => {
    expect(shortDayList(["mon", "wed", "thu", "fri"])).toBe("Mon, Wed, Thu and Fri");
    expect(shortDayList(["sat"])).toBe("Sat");
    expect(shortDayList(["sat", "sun"])).toBe("Sat and Sun");
  });
});

describe("copyButtonLabel", () => {
  it("counts days, or names the only one", () => {
    expect(copyButtonLabel(["tue", "wed", "thu", "fri"])).toBe("Copy to 4 days");
    expect(copyButtonLabel(["sat"])).toBe("Copy to Saturday");
    expect(copyButtonLabel([])).toBe("Copy");
  });
});
