import * as z from "zod";
import type { Availability } from "./availability";
import { makeRange, toMinute, type TimeRange } from "./time";
import { makeSpan, type UnavailableSpan } from "./unavailable-span";
import type { DayHours, WeeklyHours } from "./weekly-hours";
import { toIsoDate } from "./zoned-time";

/*
 * The one wire shape for availability: what Postgres stores as JSON and what the save action receives.
 * Parsing builds real domain values through makeRange and makeSpan, so a stored or posted range can't be backwards.
 */

const minute = z.number().int().min(0).max(1440).transform(toMinute);

const range = z.object({ start: minute, end: minute }).transform((bounds, ctx): TimeRange => {
  const result = makeRange(bounds);
  if (result.ok) return result.range;
  ctx.addIssue({ code: "custom", message: "A time range must end after it starts" });
  return z.NEVER;
});

const dayHours = z
  .discriminatedUnion("enabled", [
    z.object({ enabled: z.literal(false) }),
    z.object({ enabled: z.literal(true), ranges: z.tuple([range], range) }),
  ])
  .transform((day): DayHours => day);

const weeklyHours = z.object({
  mon: dayHours,
  tue: dayHours,
  wed: dayHours,
  thu: dayHours,
  fri: dayHours,
  sat: dayHours,
  sun: dayHours,
}) satisfies z.ZodType<WeeklyHours, unknown>;

const isoDate = z.string().transform((value, ctx) => {
  try {
    return toIsoDate(value);
  } catch {
    ctx.addIssue({ code: "custom", message: "Expected a calendar date like 2026-10-20" });
    return z.NEVER;
  }
});

const span = z
  .object({ from: isoDate, to: isoDate, note: z.string().max(300) })
  .transform((input, ctx): UnavailableSpan => {
    const result = makeSpan(input);
    if (result.ok) return result.span;
    ctx.addIssue({ code: "custom", message: "Days off must end on or after the day they start" });
    return z.NEVER;
  });

const timeZone = z.string().refine((zone) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}, "Unknown time zone");

const rules = z.object({
  breakMinutes: z.number().int().min(0).max(240),
  noticeHours: z.number().int().min(0).max(24 * 14),
  bookAheadDays: z.number().int().min(1).max(365),
});

export const availabilitySchema = z.object({
  timeZone,
  weekly: weeklyHours,
  unavailable: z.array(span).max(100),
  rules,
}) satisfies z.ZodType<Availability, unknown>;

export type AvailabilityJson = z.input<typeof availabilitySchema>;
type DayHoursJson = z.input<typeof dayHours>;

function rangeToJson(range: TimeRange): { start: number; end: number } {
  return { start: range.start, end: range.end };
}

function dayToJson(day: DayHours): DayHoursJson {
  if (!day.enabled) return { enabled: false };
  const [first, ...rest] = day.ranges;
  return { enabled: true, ranges: [rangeToJson(first), ...rest.map(rangeToJson)] };
}

export function availabilityToJson(availability: Availability): AvailabilityJson {
  const { weekly } = availability;
  return {
    timeZone: availability.timeZone,
    weekly: {
      mon: dayToJson(weekly.mon),
      tue: dayToJson(weekly.tue),
      wed: dayToJson(weekly.wed),
      thu: dayToJson(weekly.thu),
      fri: dayToJson(weekly.fri),
      sat: dayToJson(weekly.sat),
      sun: dayToJson(weekly.sun),
    },
    unavailable: availability.unavailable.map((span) => ({ from: span.from, to: span.to, note: span.note })),
    rules: { ...availability.rules },
  };
}
