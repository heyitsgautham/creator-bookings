import { describe, expect, it } from "vitest";
import { formatMinute, formatTimeRange, makeRange, timeOptions, toMinute } from "./time";

const range = (start: number, end: number) => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

describe("formatMinute", () => {
  it.each([
    [600, "10:00 AM"],
    [1110, "6:30 PM"],
    [0, "12:00 AM"],
    [720, "12:00 PM"],
    [675, "11:15 AM"],
    [1440, "12:00 AM"],
  ])("formats %i as %s", (minute, label) => {
    expect(formatMinute(toMinute(minute))).toBe(label);
  });
});

describe("timeOptions", () => {
  it("offers 30-minute starts from midnight to 11:30 PM", () => {
    const starts = timeOptions("start");
    expect(starts).toHaveLength(48);
    expect(starts[0]).toBe(0);
    expect(starts.at(-1)).toBe(1410);
  });

  it("offers 30-minute ends from 12:30 AM to midnight", () => {
    const ends = timeOptions("end");
    expect(ends).toHaveLength(48);
    expect(ends[0]).toBe(30);
    expect(ends.at(-1)).toBe(1440);
  });
});

describe("makeRange", () => {
  it("accepts a start before its end", () => {
    expect(makeRange({ start: toMinute(600), end: toMinute(780) })).toEqual({
      ok: true,
      range: { start: 600, end: 780 },
    });
  });

  it.each([
    [780, 600],
    [600, 600],
  ])("refuses %i to %i", (start, end) => {
    expect(makeRange({ start: toMinute(start), end: toMinute(end) })).toEqual({
      ok: false,
      reason: "end-not-after-start",
    });
  });
});

describe("formatTimeRange", () => {
  it.each([
    [600, 780, "10:00 AM – 1:00 PM"],
    [900, 1080, "3:00 – 6:00 PM"],
    [960, 990, "4:00 – 4:30 PM"],
    [660, 675, "11:00 – 11:15 AM"],
    [720, 750, "12:00 – 12:30 PM"],
  ])("formats %i to %i as %s", (start, end, label) => {
    expect(formatTimeRange(range(start, end))).toBe(label);
  });
});

describe("toMinute", () => {
  it.each([-1, 1441, 1.5])("rejects %s", (value) => {
    expect(() => toMinute(value)).toThrow(RangeError);
  });
});
