import { localMinuteOf } from "./zoned-time";

/** "Good afternoon" for the creator's local time of day. */
export function greetingFor(now: Date, timeZone: string): string {
  const hour = Math.floor(localMinuteOf(now, timeZone) / 60);
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}
