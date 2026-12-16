import { callEndsAt } from "./call";

/** Anything with a start and a length, such as a request or a booked call. */
export type TimedCall = { startsAt: Date; minutes: number };

const MINUTE_MS = 60_000;

/**
 * The booked call a request would collide with, or null when it fits. Two calls clash when they overlap, or when
 * fewer than `breakMinutes` separate one's end from the other's start, which is the creator's saved break between
 * calls. Among several clashes the earliest booked call is the one named.
 */
export function clashingCall<Booked extends TimedCall>(input: {
  request: TimedCall;
  booked: readonly Booked[];
  breakMinutes: number;
}): Booked | null {
  const gap = input.breakMinutes * MINUTE_MS;
  const start = input.request.startsAt.getTime();
  const end = callEndsAt(input.request).getTime();
  const clashes = input.booked.filter(
    (call) => start < callEndsAt(call).getTime() + gap && call.startsAt.getTime() < end + gap,
  );
  return clashes.reduce<Booked | null>(
    (earliest, call) => (earliest === null || call.startsAt.getTime() < earliest.startsAt.getTime() ? call : earliest),
    null,
  );
}
