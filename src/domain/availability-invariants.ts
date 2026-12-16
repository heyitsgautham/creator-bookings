import type { Availability } from "./availability";
import { checkRange } from "./day-ranges";
import type { UnavailableSpan } from "./unavailable-span";
import { WEEKDAYS, type DayHours, type WeeklyHours } from "./weekly-hours";
import { daysBetween } from "./zoned-time";

/*
 * Rules that hold across a whole availability value, beyond what each range and span checks on its own.
 * The save action refuses a value that breaks them, and the store writes the canonical order.
 */

export function spansOverlap(a: { from: UnavailableSpan["from"]; to: UnavailableSpan["to"] }, b: typeof a): boolean {
  return daysBetween(a.from, b.to) >= 0 && daysBetween(b.from, a.to) >= 0;
}

/** Why a value can't be saved, or null. Blocks on one day may not overlap or touch, nor may days off overlap. */
export function availabilityProblem(availability: Availability): string | null {
  for (const day of WEEKDAYS) {
    const hours = availability.weekly[day];
    if (!hours.enabled) continue;
    const clashes = hours.ranges.some((range, index) => {
      const others = hours.ranges.filter((_, other) => other !== index);
      return !checkRange({ others, start: range.start, end: range.end }).ok;
    });
    if (clashes) return `Hours on ${day} overlap`;
  }
  const spans = availability.unavailable;
  const spansClash = spans.some((span, index) => spans.some((other, at) => at !== index && spansOverlap(span, other)));
  return spansClash ? "Unavailable days overlap" : null;
}

function sortedDay(day: DayHours): DayHours {
  if (!day.enabled) return day;
  const [first, ...rest] = [...day.ranges].sort((a, b) => a.start - b.start);
  return first ? { enabled: true, ranges: [first, ...rest] } : { enabled: false };
}

/** Blocks and days off in start order, the one order the editor compares and the store writes. */
export function canonicalAvailability(availability: Availability): Availability {
  const weekly = Object.fromEntries(WEEKDAYS.map((day) => [day, sortedDay(availability.weekly[day])]));
  return {
    ...availability,
    weekly: { ...availability.weekly, ...weekly } satisfies WeeklyHours,
    unavailable: [...availability.unavailable].sort((a, b) => daysBetween(b.from, a.from)),
  };
}
