/** Minutes since local midnight, 0 to 1440. 1440 is the midnight that ends a day. */
export type Minute = number & { readonly __brand: "Minute" };

/** A start strictly before its end. Only makeRange builds one. */
export type TimeRange = { readonly start: Minute; readonly end: Minute } & { readonly __brand: "TimeRange" };

export const MINUTES_PER_DAY = 1440;
export const SLOT_MINUTES = 30;

export function toMinute(value: number): Minute {
  if (!Number.isInteger(value) || value < 0 || value > MINUTES_PER_DAY) {
    throw new RangeError(`A minute of the day must be a whole number from 0 to 1440, got ${value}`);
  }
  return value as Minute;
}

export function makeRange(bounds: { start: Minute; end: Minute }):
  | { ok: true; range: TimeRange }
  | { ok: false; reason: "end-not-after-start" } {
  if (bounds.end <= bounds.start) return { ok: false, reason: "end-not-after-start" };
  const range = { start: bounds.start, end: bounds.end } as TimeRange;
  return { ok: true, range };
}

/** The 30-minute options of the time dropdown. Starts run 12:00 AM to 11:30 PM, ends 12:30 AM to midnight. */
export function timeOptions(edge: "start" | "end"): Minute[] {
  const first = edge === "start" ? 0 : SLOT_MINUTES;
  const options: Minute[] = [];
  for (let minute = first; minute <= first + MINUTES_PER_DAY - SLOT_MINUTES; minute += SLOT_MINUTES) {
    options.push(toMinute(minute));
  }
  return options;
}

type ClockParts = { hour: number; minute: number; meridiem: "AM" | "PM" };

function clockParts(value: Minute): ClockParts {
  const ofDay = value % MINUTES_PER_DAY;
  const hour24 = Math.floor(ofDay / 60);
  return { hour: hour24 % 12 === 0 ? 12 : hour24 % 12, minute: ofDay % 60, meridiem: hour24 < 12 ? "AM" : "PM" };
}

function clock(parts: ClockParts): string {
  return `${parts.hour}:${String(parts.minute).padStart(2, "0")}`;
}

/** "10:00 AM", "6:30 PM". */
export function formatMinute(value: Minute): string {
  const parts = clockParts(value);
  return `${clock(parts)} ${parts.meridiem}`;
}

/** "10:00 AM – 1:00 PM", or "3:00 – 6:00 PM" when both ends share AM or PM. */
export function formatTimeRange(range: TimeRange): string {
  const start = clockParts(range.start);
  const end = clockParts(range.end);
  const startLabel = start.meridiem === end.meridiem ? clock(start) : formatMinute(range.start);
  return `${startLabel} – ${formatMinute(range.end)}`;
}
