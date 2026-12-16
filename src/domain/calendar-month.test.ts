import { describe, expect, it } from "vitest";
import { calendarDayState, monthGrid, monthOf, monthTitle, pickDay, shiftMonth, type DaySelection } from "./calendar-month";
import { makeSpan } from "./unavailable-span";
import { toIsoDate, type IsoDate } from "./zoned-time";

const d = (value: string): IsoDate => toIsoDate(value);
const travelling = (() => {
  const result = makeSpan({ from: d("2026-10-15"), to: d("2026-10-18"), note: "Travelling" });
  if (!result.ok) throw new Error(result.reason);
  return result.span;
})();

describe("monthGrid", () => {
  it("lays October 2026 out Monday first, starting on Thursday the 1st, as C27 does", () => {
    const grid = monthGrid({ year: 2026, month: 10 });
    expect(grid).toHaveLength(5);
    expect(grid[0]).toEqual([null, null, null, d("2026-10-01"), d("2026-10-02"), d("2026-10-03"), d("2026-10-04")]);
    expect(grid[4]).toEqual([
      d("2026-10-26"),
      d("2026-10-27"),
      d("2026-10-28"),
      d("2026-10-29"),
      d("2026-10-30"),
      d("2026-10-31"),
      null,
    ]);
  });

  it("uses six weeks when the month needs them", () => {
    expect(monthGrid({ year: 2026, month: 8 })).toHaveLength(6);
  });
});

describe("months", () => {
  it("names and steps months across a year end", () => {
    expect(monthTitle({ year: 2026, month: 10 })).toBe("October 2026");
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(monthOf(d("2026-10-20"))).toEqual({ year: 2026, month: 10 });
  });
});

describe("pickDay", () => {
  const none: DaySelection = { kind: "none" };
  const free = () => false;

  it("picks a single day, then extends it into a range, as C27 picks Oct 20 to 22", () => {
    const first = pickDay({ selection: none, day: d("2026-10-20"), isBlocked: free });
    expect(first).toEqual({ kind: "picked", from: d("2026-10-20"), to: d("2026-10-20") });
    expect(pickDay({ selection: first, day: d("2026-10-22"), isBlocked: free })).toEqual({
      kind: "picked",
      from: d("2026-10-20"),
      to: d("2026-10-22"),
    });
  });

  it("starts over from an earlier day", () => {
    const first = pickDay({ selection: none, day: d("2026-10-20"), isBlocked: free });
    expect(pickDay({ selection: first, day: d("2026-10-19"), isBlocked: free })).toEqual({
      kind: "picked",
      from: d("2026-10-19"),
      to: d("2026-10-19"),
    });
  });

  it("clears when the single picked day is clicked again", () => {
    const first = pickDay({ selection: none, day: d("2026-10-20"), isBlocked: free });
    expect(pickDay({ selection: first, day: d("2026-10-20"), isBlocked: free })).toEqual(none);
  });

  it("starts over instead of spanning days that are already unavailable", () => {
    const first = pickDay({ selection: none, day: d("2026-10-13"), isBlocked: free });
    const blocked = (day: IsoDate) => day >= "2026-10-15" && day <= "2026-10-18";
    expect(pickDay({ selection: first, day: d("2026-10-20"), isBlocked: blocked })).toEqual({
      kind: "picked",
      from: d("2026-10-20"),
      to: d("2026-10-20"),
    });
  });

  it("starts over after a finished range", () => {
    const range: DaySelection = { kind: "picked", from: d("2026-10-20"), to: d("2026-10-22") };
    expect(pickDay({ selection: range, day: d("2026-10-25"), isBlocked: free })).toEqual({
      kind: "picked",
      from: d("2026-10-25"),
      to: d("2026-10-25"),
    });
  });
});

describe("calendarDayState", () => {
  const selection: DaySelection = { kind: "picked", from: d("2026-10-20"), to: d("2026-10-22") };
  const state = (day: string) =>
    calendarDayState({ day: d(day), today: d("2026-10-12"), selection, spans: [travelling] });

  it("marks past days, days already off, and the picked range as C27 draws them", () => {
    expect(state("2026-10-11")).toBe("past");
    expect(state("2026-10-12")).toBe("free");
    expect(state("2026-10-16")).toBe("unavailable");
    expect(state("2026-10-20")).toBe("start");
    expect(state("2026-10-21")).toBe("inside");
    expect(state("2026-10-22")).toBe("end");
    expect(state("2026-10-23")).toBe("free");
  });

  it("marks a single picked day", () => {
    expect(
      calendarDayState({
        day: d("2026-10-20"),
        today: d("2026-10-12"),
        selection: { kind: "picked", from: d("2026-10-20"), to: d("2026-10-20") },
        spans: [],
      }),
    ).toBe("single");
  });
});
