import { callEndsAt, type CallKind, type FanHistory } from "./call";
import { JOIN_WINDOW_MS } from "./call-phase";
import { formatRupees, type Rupees } from "./money";
import { formatMinute } from "./time";
import { addDays, localDateOf, localMinuteOf } from "./zoned-time";

/* The words and numbers the Bookings screens print about a call, always in the creator's time zone. */

const formats = new Map<string, Intl.DateTimeFormat>();

function format(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  const cached = formats.get(key);
  if (cached) return cached;
  const created = new Intl.DateTimeFormat(locale, options);
  formats.set(key, created);
  return created;
}

type Timed = { startsAt: Date; minutes: number };
type Summary = Timed & { kind: CallKind; price: Rupees };

/** "Thu, Oct 8". */
export function callDayLabel(instant: Date, timeZone: string): string {
  return format("en-US", { weekday: "short", month: "short", day: "numeric", timeZone }).format(instant);
}

/** "4:00 PM". */
export function clockLabel(instant: Date, timeZone: string): string {
  return formatMinute(localMinuteOf(instant, timeZone));
}

/** "4:00 – 4:30 PM", or "11:45 AM – 12:15 PM" when the call crosses noon or midnight. */
export function clockRangeLabel(call: Timed, timeZone: string): string {
  const start = clockLabel(call.startsAt, timeZone);
  const end = clockLabel(callEndsAt(call), timeZone);
  const sameHalf = start.slice(-2) === end.slice(-2);
  return `${sameHalf ? start.slice(0, -3) : start} – ${end}`;
}

/** "IST" for India; other zones read as their offset, like "GMT-5". */
function zoneLabel(instant: Date, timeZone: string): string {
  const parts = format("en-IN", { timeZone, timeZoneName: "short" }).formatToParts(instant);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? timeZone;
}

/** The request card's "Thu, Oct 8 · 4:00 – 4:30 PM", with the zone added in the details panel. */
export function whenLabel(call: Timed, timeZone: string, place: "card" | "panel"): string {
  const label = `${callDayLabel(call.startsAt, timeZone)} · ${clockRangeLabel(call, timeZone)}`;
  return place === "panel" ? `${label} ${zoneLabel(call.startsAt, timeZone)}` : label;
}

/** "Today", "Tomorrow", or the day itself. */
export function relativeDayLabel(instant: Date, now: Date, timeZone: string): string {
  const day = localDateOf(instant, timeZone);
  const today = localDateOf(now, timeZone);
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  return callDayLabel(instant, timeZone);
}

export type DateBadge = { today: boolean; label: string; day: number };

/** The square date on an upcoming row: dark "TODAY 5" for today, grey "WED 7" otherwise. */
export function dateBadge(instant: Date, now: Date, timeZone: string): DateBadge {
  const date = localDateOf(instant, timeZone);
  const today = date === localDateOf(now, timeZone);
  const weekday = format("en-US", { weekday: "short", timeZone }).format(instant).toUpperCase();
  return { today, label: today ? "TODAY" : weekday, day: Number(date.slice(8, 10)) };
}

const KIND: Record<CallKind, string> = { video: "Video", voice: "Voice" };

/** "Video · 30 min". */
export function kindLengthLabel(kind: CallKind, minutes: number): string {
  return `${KIND[kind]} · ${minutes} min`;
}

/** "Video call · 30 min". */
export function callTypeLabel(kind: CallKind, minutes: number): string {
  return `${KIND[kind]} call · ${minutes} min`;
}

/** "4:00 – 4:30 PM · Video · 30 min · ₹1,500" on an upcoming row. */
export function upcomingMetaLabel(call: Summary, timeZone: string): string {
  return `${clockRangeLabel(call, timeZone)} · ${kindLengthLabel(call.kind, call.minutes)} · ${formatRupees(call.price)}`;
}

/** "Thu, Oct 8 · 4:00 PM · Video · 30 min · ₹1,500" under the decline modal's title. */
export function declineSummaryLabel(call: Summary, timeZone: string): string {
  return `${callDayLabel(call.startsAt, timeZone)} · ${clockLabel(call.startsAt, timeZone)} · ${kindLengthLabel(call.kind, call.minutes)} · ${formatRupees(call.price)}`;
}

/** "Today · 4:00 PM · Video · 30 min" on the next call card. */
export function nextCallMetaLabel(call: Summary, now: Date, timeZone: string): string {
  return `${relativeDayLabel(call.startsAt, now, timeZone)} · ${clockLabel(call.startsAt, timeZone)} · ${kindLengthLabel(call.kind, call.minutes)}`;
}

/** The next call card's disabled button before the join window: "Opens at 3:50 PM". */
export function opensAtLabel(call: { startsAt: Date }, timeZone: string): string {
  return `Opens at ${clockLabel(new Date(call.startsAt.getTime() - JOIN_WINDOW_MS), timeZone)}`;
}

/** "First-time booking" or "Booked 2 calls before". */
export function fanHistoryLabel(history: FanHistory): string {
  if (history === "first-time") return "First-time booking";
  return `Booked ${history.bookedBefore} ${history.bookedBefore === 1 ? "call" : "calls"} before`;
}

/** "Fan since Aug 2026". */
export function fanSinceLabel(since: Date, timeZone: string): string {
  return `Fan since ${format("en-US", { month: "short", year: "numeric", timeZone }).format(since)}`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** The slot conflict note: a middle dot on the card, a dash in the details panel, as drawn. */
export function slotConflictLabel(others: number, place: "card" | "panel"): string {
  const count = `${others} other ${others === 1 ? "request" : "requests"} for this time`;
  return `${count} ${place === "card" ? "·" : "—"} the first one you accept gets the slot`;
}

/** Why "Accept" was refused: the booked call that holds the time, and the break that keeps them apart. */
export function slotTakenLabel(
  taken: { bookedWith: string; bookedAt: Date; breakMinutes: number },
  now: Date,
  timeZone: string,
): string {
  const day = relativeDayLabel(taken.bookedAt, now, timeZone);
  const when = day === "Today" || day === "Tomorrow" ? day.toLowerCase() : `on ${day}`;
  const gap = taken.breakMinutes > 0 ? `, counting your ${taken.breakMinutes} min break` : "";
  return `It clashes with your ${clockLabel(taken.bookedAt, timeZone)} call with ${firstName(taken.bookedWith)} ${when}${gap}.`;
}
