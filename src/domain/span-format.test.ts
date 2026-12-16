import { describe, expect, it } from "vitest";
import { bookedCallLine, existingSpansHint, selectionSummary, spanBadge } from "./span-format";
import { makeSpan } from "./unavailable-span";
import { toIsoDate } from "./zoned-time";

const span = (from: string, to: string, note = "") => {
  const result = makeSpan({ from: toIsoDate(from), to: toIsoDate(to), note });
  if (!result.ok) throw new Error(result.reason);
  return result.span;
};

describe("spanBadge", () => {
  it("draws the C5 date badge", () => {
    expect(spanBadge(span("2026-10-15", "2026-10-18"))).toEqual({ month: "OCT", days: "15–18" });
    expect(spanBadge(span("2026-10-20", "2026-10-20"))).toEqual({ month: "OCT", days: "20" });
    expect(spanBadge(span("2026-10-30", "2026-11-02"))).toEqual({ month: "OCT–NOV", days: "30–2" });
  });
});

describe("selectionSummary", () => {
  it("reads like the C27 summary bar", () => {
    expect(selectionSummary({ from: toIsoDate("2026-10-20"), to: toIsoDate("2026-10-22") })).toBe(
      "Tue, Oct 20 – Thu, Oct 22 · 3 days unavailable",
    );
    expect(selectionSummary({ from: toIsoDate("2026-10-20"), to: toIsoDate("2026-10-20") })).toBe(
      "Tue, Oct 20 · 1 day unavailable",
    );
  });
});

describe("existingSpansHint", () => {
  it("names the days already off, as C27 does under the calendar", () => {
    expect(existingSpansHint([span("2026-10-15", "2026-10-18", "Travelling")])).toBe(
      "Oct 15–18 is already unavailable (Travelling)",
    );
    expect(existingSpansHint([span("2026-10-15", "2026-10-18", "Travelling"), span("2026-10-30", "2026-11-02")])).toBe(
      "Oct 15–18 (Travelling) and Oct 30 – Nov 2 are already unavailable",
    );
    expect(existingSpansHint([])).toBeNull();
  });
});

describe("bookedCallLine", () => {
  it("reads like a C27 warning row in the creator's zone", () => {
    expect(bookedCallLine({ startsAt: new Date("2026-10-21T12:30:00Z"), kind: "voice" }, "Asia/Kolkata")).toBe(
      "Wed, Oct 21 · 6:00 PM · Voice",
    );
  });
});
