import { describe, expect, it } from "vitest";
import { checkRange, insertRange, optionInUse, suggestRange, withoutRange } from "./day-ranges";
import { makeRange, toMinute, type TimeRange } from "./time";

const range = (start: number, end: number): TimeRange => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

const hours = (h: number) => toMinute(h * 60);
const monday = [range(600, 780), range(900, 1080)];

describe("checkRange", () => {
  it("accepts a range in free time", () => {
    expect(checkRange({ others: monday, start: hours(19), end: hours(21) })).toEqual({ ok: true, range: range(1140, 1260) });
  });

  it("refuses an end before its start", () => {
    expect(checkRange({ others: monday, start: hours(21), end: hours(19) })).toEqual({
      ok: false,
      problem: { kind: "end-not-after-start" },
    });
  });

  it("refuses an end equal to its start", () => {
    expect(checkRange({ others: [], start: hours(9), end: hours(9) })).toEqual({
      ok: false,
      problem: { kind: "end-not-after-start" },
    });
  });

  it("refuses a range that overlaps another", () => {
    expect(checkRange({ others: monday, start: hours(12), end: hours(14) })).toEqual({
      ok: false,
      problem: { kind: "overlaps", other: range(600, 780) },
    });
  });

  it("refuses a range that wraps another", () => {
    expect(checkRange({ others: monday, start: hours(14), end: hours(20) })).toEqual({
      ok: false,
      problem: { kind: "overlaps", other: range(900, 1080) },
    });
  });

  it("refuses a range that touches another, as C25 greys the shared edge", () => {
    expect(checkRange({ others: monday, start: hours(18), end: hours(19) })).toMatchObject({ ok: false });
  });
});

describe("optionInUse", () => {
  it("greys the times inside or at the edge of a block, as C25 shows for 6:00 PM", () => {
    expect(optionInUse({ others: monday, minute: hours(18) })).toBe(true);
    expect(optionInUse({ others: monday, minute: toMinute(18 * 60 + 30) })).toBe(false);
    expect(optionInUse({ others: monday, minute: hours(11) })).toBe(true);
    expect(optionInUse({ others: monday, minute: hours(14) })).toBe(false);
  });
});

describe("suggestRange", () => {
  it("starts an hour after the last block and runs two hours, as C25 shows 7:00 to 9:00 PM", () => {
    expect(suggestRange(monday)).toEqual(range(1140, 1260));
  });

  it("offers a working day when the day has no hours", () => {
    expect(suggestRange([])).toEqual(range(600, 1080));
  });

  it("stops at midnight", () => {
    expect(suggestRange([range(600, 1290)])).toEqual(range(1350, 1440));
  });

  it("finds the first free gap when the evening is taken", () => {
    expect(suggestRange([range(0, 600), range(660, 1440)])).toBeNull();
    expect(suggestRange([range(0, 480), range(780, 1440)])).toEqual(range(510, 630));
  });

  it("returns null when no 30 minutes are free", () => {
    expect(suggestRange([range(0, 1440)])).toBeNull();
  });
});

describe("insertRange and withoutRange", () => {
  it("keeps ranges in start order", () => {
    expect(insertRange([range(900, 1080)], range(600, 780))).toEqual(monday);
  });

  it("removes the matching range only", () => {
    expect(withoutRange(monday, range(600, 780))).toEqual([range(900, 1080)]);
  });
});
