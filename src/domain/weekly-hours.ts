import type { TimeRange } from "./time";

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_NAMES: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export type DayHours = { enabled: false } | { enabled: true; ranges: [TimeRange, ...TimeRange[]] };
export type WeeklyHours = Record<Weekday, DayHours>;

function sameHours(a: DayHours, b: DayHours): boolean {
  if (!a.enabled || !b.enabled) return a.enabled === b.enabled;
  return (
    a.ranges.length === b.ranges.length &&
    a.ranges.every((range, index) => range.start === b.ranges[index]?.start && range.end === b.ranges[index]?.end)
  );
}

/** Gives every target day the source day's hours, turning it on if it was off. */
export function copyHours(input: { weekly: WeeklyHours; from: Weekday; to: readonly Weekday[] }): WeeklyHours {
  const copied = { ...input.weekly };
  for (const day of input.to) copied[day] = input.weekly[input.from];
  return copied;
}

/** The other days whose hours already equal the source day's, for the "Same hours" state. */
export function daysMatching(input: { weekly: WeeklyHours; from: Weekday }): Weekday[] {
  return WEEKDAYS.filter((day) => day !== input.from && sameHours(input.weekly[day], input.weekly[input.from]));
}
