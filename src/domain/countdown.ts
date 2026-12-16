const MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;

/** Whole minutes still to go, rounded up so a freshly seeded "2h 15m" never reads "2h 14m". */
function minutesUntil(target: Date, now: Date): number {
  return Math.ceil((target.getTime() - now.getTime()) / MINUTE);
}

/** "8 min", "2h 15m", "3h", "2d 4h". */
function durationLabel(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} min`;
  if (totalMinutes < MINUTES_PER_DAY) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
  }
  const days = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const hours = Math.floor((totalMinutes % MINUTES_PER_DAY) / 60);
  return hours === 0 ? `${days}d` : `${days}d ${hours}h`;
}

/** "Respond in 22h" on a request card. Hours round to the nearest hour. */
export function respondByLabel(respondBy: Date, now: Date): string {
  const minutes = minutesUntil(respondBy, now);
  if (minutes <= 0) return "Expired";
  if (minutes < 60) return `Respond in ${minutes} min`;
  return `Respond in ${Math.round(minutes / 60)}h`;
}

/** "Starts in 2h 15m" or "Starts in 8 min" on an upcoming row. */
export function startsInLabel(startsAt: Date, now: Date): string {
  return `Starts in ${durationLabel(Math.max(minutesUntil(startsAt, now), 0))}`;
}

/** "in 2h 15m" on the next call card. */
export function timeUntilLabel(startsAt: Date, now: Date): string {
  return `in ${durationLabel(Math.max(minutesUntil(startsAt, now), 0))}`;
}

/** "Started 2 min ago" once a call is live. */
export function startedAgoLabel(startsAt: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - startsAt.getTime()) / MINUTE);
  if (minutes < 1) return "Started just now";
  if (minutes < 60) return `Started ${minutes} min ago`;
  return `Started ${Math.floor(minutes / 60)}h ago`;
}
