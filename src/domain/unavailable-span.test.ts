import { describe, expect, it } from "vitest";
import { callsInSpan, makeSpan, spanDays } from "./unavailable-span";
import { toIsoDate } from "./zoned-time";

const IST = "Asia/Kolkata";
const span = (from: string, to: string) => {
  const result = makeSpan({ from: toIsoDate(from), to: toIsoDate(to), note: "" });
  if (!result.ok) throw new Error(result.reason);
  return result.span;
};

describe("makeSpan", () => {
  it("accepts a single day", () => {
    expect(makeSpan({ from: toIsoDate("2026-10-20"), to: toIsoDate("2026-10-20"), note: "" }).ok).toBe(true);
  });

  it("refuses an end before its start", () => {
    expect(makeSpan({ from: toIsoDate("2026-10-22"), to: toIsoDate("2026-10-20"), note: "" })).toEqual({
      ok: false,
      reason: "end-before-start",
    });
  });
});

describe("spanDays", () => {
  it("counts both ends", () => {
    expect(spanDays(span("2026-10-20", "2026-10-22"))).toBe(3);
  });
});

describe("callsInSpan", () => {
  const calls = [
    { name: "inside", startsAt: new Date("2026-10-21T04:30:00Z") },
    { name: "late night first day", startsAt: new Date("2026-10-19T19:00:00Z") },
    { name: "after the last day", startsAt: new Date("2026-10-22T20:00:00Z") },
    { name: "before", startsAt: new Date("2026-10-19T10:00:00Z") },
  ];

  it("keeps calls whose local date falls inside the span", () => {
    expect(callsInSpan({ span: span("2026-10-20", "2026-10-22"), calls, timeZone: IST }).map((c) => c.name)).toEqual([
      "inside",
      "late night first day",
    ]);
  });
});
