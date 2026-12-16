import type { CallKind } from "./call";
import { formatMinute } from "./time";
import { localDateOf, localMinuteOf, daysBetween, type IsoDate } from "./zoned-time";

/* How days off read in the C5 card and the C27 modal. Dates are calendar dates, formatted in UTC on purpose. */

type DateRange = { from: IsoDate; to: IsoDate };

const asDate = (date: IsoDate) => new Date(`${date}T00:00:00Z`);
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

const dayOfMonth = (date: IsoDate) => asDate(date).getUTCDate();
const month = (date: IsoDate) => monthShort.format(asDate(date));

/** The badge on a C5 row: "OCT" over "15–18". */
export function spanBadge(span: DateRange): { month: string; days: string } {
  const sameMonth = month(span.from) === month(span.to);
  const months = sameMonth ? month(span.from) : `${month(span.from)}–${month(span.to)}`;
  const days = span.from === span.to ? `${dayOfMonth(span.from)}` : `${dayOfMonth(span.from)}–${dayOfMonth(span.to)}`;
  return { month: months.toUpperCase(), days };
}

/** "Oct 15–18", "Oct 20", or "Oct 30 – Nov 2". */
function shortRange(span: DateRange): string {
  if (span.from === span.to) return `${month(span.from)} ${dayOfMonth(span.from)}`;
  if (month(span.from) === month(span.to)) return `${month(span.from)} ${dayOfMonth(span.from)}–${dayOfMonth(span.to)}`;
  return `${month(span.from)} ${dayOfMonth(span.from)} – ${month(span.to)} ${dayOfMonth(span.to)}`;
}

/** "Tue, Oct 20". */
export function formatDayLabel(date: IsoDate): string {
  return dayLabel.format(asDate(date));
}

/** The C27 summary bar: "Tue, Oct 20 – Thu, Oct 22 · 3 days unavailable". */
export function selectionSummary(span: DateRange): string {
  const days = daysBetween(span.from, span.to) + 1;
  const dates = span.from === span.to ? formatDayLabel(span.from) : `${formatDayLabel(span.from)} – ${formatDayLabel(span.to)}`;
  return `${dates} · ${days} ${days === 1 ? "day" : "days"} unavailable`;
}

/** The line under the C27 calendar naming days already off, or null when there are none. */
export function existingSpansHint(spans: readonly (DateRange & { note: string })[]): string | null {
  const [only] = spans;
  if (only === undefined) return null;
  if (spans.length === 1) return `${shortRange(only)} is already unavailable${only.note ? ` (${only.note})` : ""}`;
  const names = spans.map((span) => (span.note ? `${shortRange(span)} (${span.note})` : shortRange(span)));
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)} are already unavailable`;
}

const KIND_LABEL: Record<CallKind, string> = { video: "Video", voice: "Voice" };

/** A C27 warning row: "Wed, Oct 21 · 6:00 PM · Voice". */
export function bookedCallLine(call: { startsAt: Date; kind: CallKind }, timeZone: string): string {
  const date = formatDayLabel(localDateOf(call.startsAt, timeZone));
  return `${date} · ${formatMinute(localMinuteOf(call.startsAt, timeZone))} · ${KIND_LABEL[call.kind]}`;
}
