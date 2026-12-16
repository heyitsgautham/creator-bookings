import type { UnavailableSpan } from "./unavailable-span";
import { addDays, daysBetween, toIsoDate, type IsoDate } from "./zoned-time";

/** A calendar month. month runs 1 to 12. */
export type YearMonth = { year: number; month: number };

/** What the C27 calendar has picked: nothing, one day (from equals to), or a range of days. */
export type DaySelection = { kind: "none" } | { kind: "picked"; from: IsoDate; to: IsoDate };

/** How one day cell draws in C27. */
export type CalendarDay = "past" | "unavailable" | "free" | "single" | "start" | "inside" | "end";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function firstOf(ym: YearMonth): IsoDate {
  return toIsoDate(`${ym.year}-${pad(ym.month)}-01`);
}

export function monthOf(date: IsoDate): YearMonth {
  const [year, month] = date.split("-").map(Number);
  return { year: year ?? 1970, month: month ?? 1 };
}

export function shiftMonth(ym: YearMonth, delta: number): YearMonth {
  const index = ym.year * 12 + (ym.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Negative when a comes first. */
export function compareMonths(a: YearMonth, b: YearMonth): number {
  return a.year * 12 + a.month - (b.year * 12 + b.month);
}

const titleFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** "October 2026". */
export function monthTitle(ym: YearMonth): string {
  return titleFormat.format(new Date(`${firstOf(ym)}T00:00:00Z`));
}

/** Monday 0 to Sunday 6, for a calendar date. */
export function weekdayIndex(date: IsoDate): number {
  return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** The month as Monday-first weeks, with null in the cells outside it. */
export function monthGrid(ym: YearMonth): (IsoDate | null)[][] {
  const first = firstOf(ym);
  const length = daysBetween(first, firstOf(shiftMonth(ym, 1)));
  const cells: (IsoDate | null)[] = [
    ...Array.from({ length: weekdayIndex(first) }, () => null),
    ...Array.from({ length }, (_, offset) => addDays(first, offset)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

function isBefore(a: IsoDate, b: IsoDate): boolean {
  return daysBetween(a, b) > 0;
}

/**
 * One click on a day. The first click picks a single day; a later day then extends it into a range, unless a
 * blocked day sits between them, in which case the picking starts over. A click after a finished range starts
 * over, and clicking the single picked day again clears it.
 */
export function pickDay(input: { selection: DaySelection; day: IsoDate; isBlocked: (day: IsoDate) => boolean }): DaySelection {
  const { selection, day } = input;
  const single: DaySelection = { kind: "picked", from: day, to: day };
  if (selection.kind === "none" || selection.from !== selection.to) return single;
  if (day === selection.from) return { kind: "none" };
  if (isBefore(day, selection.from)) return single;
  const between = daysBetween(selection.from, day);
  for (let offset = 1; offset <= between; offset += 1) {
    if (input.isBlocked(addDays(selection.from, offset))) return single;
  }
  return { kind: "picked", from: selection.from, to: day };
}

export function inSpan(day: IsoDate, span: { from: IsoDate; to: IsoDate }): boolean {
  return daysBetween(span.from, day) >= 0 && daysBetween(day, span.to) >= 0;
}

export function calendarDayState(input: {
  day: IsoDate;
  today: IsoDate;
  selection: DaySelection;
  spans: readonly UnavailableSpan[];
}): CalendarDay {
  const { day, selection } = input;
  if (isBefore(day, input.today)) return "past";
  if (input.spans.some((span) => inSpan(day, span))) return "unavailable";
  if (selection.kind === "none" || !inSpan(day, selection)) return "free";
  if (selection.from === selection.to) return "single";
  if (day === selection.from) return "start";
  if (day === selection.to) return "end";
  return "inside";
}
