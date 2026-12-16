import type { Availability } from "./availability";
import { inSpan, weekdayIndex } from "./calendar-month";
import { SLOT_MINUTES, toMinute } from "./time";
import { WEEKDAYS } from "./weekly-hours";
import { addDays, atLocalTime, localDateOf } from "./zoned-time";

const HOUR_MS = 60 * 60_000;

/**
 * The first start a fan could book for a call of this length: inside the weekly hours, off the unavailable
 * days, after the notice period and within the booking window. Null when nothing fits.
 */
export function nextBookableStart(input: { availability: Availability; now: Date; minutes: number }): Date | null {
  const { availability, now, minutes } = input;
  const { timeZone, rules } = availability;
  const earliest = now.getTime() + rules.noticeHours * HOUR_MS;
  const today = localDateOf(now, timeZone);

  for (let offset = 0; offset <= rules.bookAheadDays; offset += 1) {
    const date = addDays(today, offset);
    if (availability.unavailable.some((span) => inSpan(date, span))) continue;
    const day = availability.weekly[WEEKDAYS[weekdayIndex(date)]];
    if (!day.enabled) continue;
    for (const range of day.ranges) {
      for (let start: number = range.start; start + minutes <= range.end; start += SLOT_MINUTES) {
        const at = atLocalTime({ date, minute: toMinute(start), timeZone });
        if (at.getTime() >= earliest) return at;
      }
    }
  }
  return null;
}
