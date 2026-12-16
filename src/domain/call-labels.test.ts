import { describe, expect, it } from "vitest";
import {
  callDayLabel,
  callTypeLabel,
  clockLabel,
  clockRangeLabel,
  dateBadge,
  declineSummaryLabel,
  fanHistoryLabel,
  fanSinceLabel,
  firstName,
  kindLengthLabel,
  nextCallMetaLabel,
  opensAtLabel,
  slotConflictLabel,
  slotTakenLabel,
  upcomingMetaLabel,
  whenLabel,
} from "./call-labels";
import { toRupees } from "./money";
import { upcoming } from "./test-support/calls";

const IST = "Asia/Kolkata";
/** Thu, Oct 8 2026, 4:00 PM in India. */
const fourPm = new Date("2026-10-08T10:30:00Z");
const call = { ...upcoming({ id: "kabir", startsAt: fourPm }), price: toRupees(1500) };

describe("day and clock labels", () => {
  it("names the day and time in the creator's zone", () => {
    expect(callDayLabel(fourPm, IST)).toBe("Thu, Oct 8");
    expect(clockLabel(fourPm, IST)).toBe("4:00 PM");
    expect(opensAtLabel(call, IST)).toBe("Opens at 3:50 PM");
  });

  it.each([
    ["2026-10-08T10:30:00Z", 30, "4:00 – 4:30 PM"],
    ["2026-10-09T05:30:00Z", 15, "11:00 – 11:15 AM"],
    ["2026-10-09T06:15:00Z", 30, "11:45 AM – 12:15 PM"],
    ["2026-10-09T18:15:00Z", 30, "11:45 PM – 12:15 AM"],
  ])("formats a call from %s lasting %i min as %s", (iso, minutes, label) => {
    expect(clockRangeLabel({ startsAt: new Date(iso), minutes }, IST)).toBe(label);
  });

  it("writes the when line on the card, and with the zone in the panel", () => {
    expect(whenLabel(call, IST, "card")).toBe("Thu, Oct 8 · 4:00 – 4:30 PM");
    expect(whenLabel(call, IST, "panel")).toBe("Thu, Oct 8 · 4:00 – 4:30 PM IST");
  });
});

describe("dateBadge", () => {
  const morning = new Date("2026-10-08T03:00:00Z");
  it("marks a call today", () => {
    expect(dateBadge(fourPm, morning, IST)).toEqual({ today: true, label: "TODAY", day: 8 });
  });
  it("names the weekday of a later call", () => {
    expect(dateBadge(new Date("2026-10-10T06:30:00Z"), morning, IST)).toEqual({ today: false, label: "SAT", day: 10 });
  });
  it("uses the creator's zone, not UTC, to decide today", () => {
    expect(dateBadge(new Date("2026-10-08T19:00:00Z"), morning, IST).label).toBe("FRI");
  });
});

describe("call summaries", () => {
  it("labels kind and length", () => {
    expect(kindLengthLabel("video", 30)).toBe("Video · 30 min");
    expect(kindLengthLabel("voice", 15)).toBe("Voice · 15 min");
    expect(callTypeLabel("video", 30)).toBe("Video call · 30 min");
  });

  it("writes the upcoming row, decline modal and next call lines", () => {
    expect(upcomingMetaLabel(call, IST)).toBe("4:00 – 4:30 PM · Video · 30 min · ₹1,500");
    expect(declineSummaryLabel(call, IST)).toBe("Thu, Oct 8 · 4:00 PM · Video · 30 min · ₹1,500");
    expect(nextCallMetaLabel(call, new Date("2026-10-08T08:15:00Z"), IST)).toBe("Today · 4:00 PM · Video · 30 min");
    expect(nextCallMetaLabel(call, new Date("2026-10-07T08:15:00Z"), IST)).toBe("Tomorrow · 4:00 PM · Video · 30 min");
    expect(nextCallMetaLabel(call, new Date("2026-10-05T08:15:00Z"), IST)).toBe("Thu, Oct 8 · 4:00 PM · Video · 30 min");
  });
});

describe("fan labels", () => {
  it.each([
    ["first-time" as const, "First-time booking"],
    [{ bookedBefore: 1 }, "Booked 1 call before"],
    [{ bookedBefore: 2 }, "Booked 2 calls before"],
  ])("labels history %j as %s", (history, label) => {
    expect(fanHistoryLabel(history)).toBe(label);
  });

  it("names the month a fan joined and their first name", () => {
    expect(fanSinceLabel(new Date("2026-08-10T10:00:00Z"), IST)).toBe("Fan since Aug 2026");
    expect(firstName("Priya Sharma")).toBe("Priya");
    expect(firstName("  Kabir  ")).toBe("Kabir");
  });

  it("explains competing requests on the card and in the panel", () => {
    expect(slotConflictLabel(1, "card")).toBe("1 other request for this time · the first one you accept gets the slot");
    expect(slotConflictLabel(2, "panel")).toBe("2 other requests for this time — the first one you accept gets the slot");
  });
});

describe("slotTakenLabel", () => {
  const morning = new Date("2026-10-08T03:00:00Z");
  it("names the booked call that holds the time, and the break when there is one", () => {
    expect(slotTakenLabel({ bookedWith: "Isha Verma", bookedAt: fourPm, breakMinutes: 15 }, morning, IST)).toBe(
      "It clashes with your 4:00 PM call with Isha today, counting your 15 min break.",
    );
    expect(slotTakenLabel({ bookedWith: "Isha Verma", bookedAt: fourPm, breakMinutes: 0 }, morning, IST)).toBe(
      "It clashes with your 4:00 PM call with Isha today.",
    );
  });
  it("says tomorrow, or the date further out", () => {
    const dayBefore = new Date("2026-10-07T03:00:00Z");
    const weekBefore = new Date("2026-10-01T03:00:00Z");
    expect(slotTakenLabel({ bookedWith: "Dev", bookedAt: fourPm, breakMinutes: 0 }, dayBefore, IST)).toBe(
      "It clashes with your 4:00 PM call with Dev tomorrow.",
    );
    expect(slotTakenLabel({ bookedWith: "Dev", bookedAt: fourPm, breakMinutes: 0 }, weekBefore, IST)).toBe(
      "It clashes with your 4:00 PM call with Dev on Thu, Oct 8.",
    );
  });
});

