import { describe, expect, it } from "vitest";
import { addDays, atLocalTime, localDateOf, localMinuteOf, toIsoDate } from "./zoned-time";
import { toMinute } from "./time";

const IST = "Asia/Kolkata";

describe("localDateOf", () => {
  it("reads the calendar date in the creator's zone", () => {
    expect(localDateOf(new Date("2026-10-19T19:00:00Z"), IST)).toBe("2026-10-20");
    expect(localDateOf(new Date("2026-10-19T18:00:00Z"), IST)).toBe("2026-10-19");
  });
});

describe("localMinuteOf", () => {
  it("reads minutes since local midnight", () => {
    expect(localMinuteOf(new Date("2026-10-08T10:30:00Z"), IST)).toBe(16 * 60);
  });
});

describe("atLocalTime", () => {
  it("builds the instant for a local date and time", () => {
    expect(atLocalTime({ date: toIsoDate("2026-10-08"), minute: toMinute(960), timeZone: IST })).toEqual(
      new Date("2026-10-08T10:30:00Z"),
    );
  });

  it("works in a zone with daylight saving", () => {
    expect(atLocalTime({ date: toIsoDate("2026-07-01"), minute: toMinute(540), timeZone: "Europe/London" })).toEqual(
      new Date("2026-07-01T08:00:00Z"),
    );
  });
});

describe("addDays", () => {
  it("crosses month ends", () => {
    expect(addDays(toIsoDate("2026-10-30"), 3)).toBe("2026-11-02");
    expect(addDays(toIsoDate("2026-10-02"), -3)).toBe("2026-09-29");
  });
});

describe("toIsoDate", () => {
  it.each(["2026-13-01", "2026-02-30", "26-10-01", ""])("rejects %s", (value) => {
    expect(() => toIsoDate(value)).toThrow(RangeError);
  });
});
