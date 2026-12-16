import { describe, expect, it } from "vitest";
import { availabilitySchema, availabilityToJson } from "./availability-schema";

const stored = {
  timeZone: "Asia/Kolkata",
  weekly: {
    mon: { enabled: true, ranges: [{ start: 600, end: 780 }, { start: 900, end: 1080 }] },
    tue: { enabled: true, ranges: [{ start: 600, end: 780 }] },
    wed: { enabled: true, ranges: [{ start: 600, end: 1080 }] },
    thu: { enabled: true, ranges: [{ start: 660, end: 780 }] },
    fri: { enabled: true, ranges: [{ start: 600, end: 960 }] },
    sat: { enabled: true, ranges: [{ start: 660, end: 840 }] },
    sun: { enabled: false },
  },
  unavailable: [{ from: "2026-10-15", to: "2026-10-18", note: "Travelling" }],
  rules: { breakMinutes: 15, noticeHours: 24, bookAheadDays: 30 },
};

describe("availabilitySchema", () => {
  it("round-trips the stored shape", () => {
    expect(availabilityToJson(availabilitySchema.parse(stored))).toEqual(stored);
  });

  it("refuses a range that ends before it starts", () => {
    const broken = { ...stored, weekly: { ...stored.weekly, mon: { enabled: true, ranges: [{ start: 780, end: 600 }] } } };
    expect(availabilitySchema.safeParse(broken).success).toBe(false);
  });

  it("refuses an enabled day with no ranges", () => {
    const broken = { ...stored, weekly: { ...stored.weekly, mon: { enabled: true, ranges: [] } } };
    expect(availabilitySchema.safeParse(broken).success).toBe(false);
  });

  it("refuses days off that end before they start", () => {
    const broken = { ...stored, unavailable: [{ from: "2026-10-18", to: "2026-10-15", note: "" }] };
    expect(availabilitySchema.safeParse(broken).success).toBe(false);
  });

  it("refuses an unknown time zone", () => {
    expect(availabilitySchema.safeParse({ ...stored, timeZone: "Mars/Olympus" }).success).toBe(false);
  });
});
