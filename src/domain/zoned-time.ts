import { toMinute, type Minute } from "./time";

/** A calendar date, "2026-10-20". */
export type IsoDate = string & { readonly __brand: "IsoDate" };

const MS_PER_DAY = 86_400_000;

export function toIsoDate(value: string): IsoDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const [year, month, day] = match ? [Number(match[1]), Number(match[2]), Number(match[3])] : [0, 0, 0];
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (!match || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new RangeError(`Expected a calendar date like 2026-10-20, got "${value}"`);
  }
  return value as IsoDate;
}

const wallClocks = new Map<string, Intl.DateTimeFormat>();

function wallClock(timeZone: string): Intl.DateTimeFormat {
  const cached = wallClocks.get(timeZone);
  if (cached) return cached;
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  wallClocks.set(timeZone, format);
  return format;
}

type WallTime = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function wallTime(instant: Date, timeZone: string): WallTime {
  const parts = Object.fromEntries(
    wallClock(timeZone)
      .formatToParts(instant)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
  return {
    year: parts.year ?? 0,
    month: parts.month ?? 0,
    day: parts.day ?? 0,
    hour: parts.hour ?? 0,
    minute: parts.minute ?? 0,
    second: parts.second ?? 0,
  };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** The calendar date an instant falls on in a zone. */
export function localDateOf(instant: Date, timeZone: string): IsoDate {
  const wall = wallTime(instant, timeZone);
  return toIsoDate(`${wall.year}-${pad(wall.month)}-${pad(wall.day)}`);
}

/** Minutes since local midnight for an instant in a zone. */
export function localMinuteOf(instant: Date, timeZone: string): Minute {
  const wall = wallTime(instant, timeZone);
  return toMinute(wall.hour * 60 + wall.minute);
}

/** How far the zone's wall clock runs ahead of UTC at an instant, in ms. */
function zoneOffset(instant: Date, timeZone: string): number {
  const wall = wallTime(instant, timeZone);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The instant a local date and time names in a zone. */
export function atLocalTime(input: { date: IsoDate; minute: Minute; timeZone: string }): Date {
  const [year, month, day] = input.date.split("-").map(Number);
  const wallAsUtc = Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1) + input.minute * 60_000;
  const firstGuess = wallAsUtc - zoneOffset(new Date(wallAsUtc), input.timeZone);
  return new Date(wallAsUtc - zoneOffset(new Date(firstGuess), input.timeZone));
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const shifted = new Date(Date.parse(`${date}T00:00:00Z`) + days * MS_PER_DAY);
  return toIsoDate(shifted.toISOString().slice(0, 10));
}

/** Whole days from one date to another, so a date minus itself is 0. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY);
}

