/** Where a call sits relative to the clock. Derived on every render, never stored. */
export type CallPhase =
  | { kind: "scheduled"; startsIn: number }
  | { kind: "join-window"; startsIn: number }
  | { kind: "live"; startedAgo: number }
  | { kind: "ended" };

/** The join button opens this long before the start. */
export const JOIN_WINDOW_MS = 10 * 60_000;

export function callPhase(call: { startsAt: Date; minutes: number }, now: Date): CallPhase {
  const startsIn = call.startsAt.getTime() - now.getTime();
  if (startsIn > JOIN_WINDOW_MS) return { kind: "scheduled", startsIn };
  if (startsIn > 0) return { kind: "join-window", startsIn };
  const startedAgo = now.getTime() - call.startsAt.getTime();
  if (startedAgo < call.minutes * 60_000) return { kind: "live", startedAgo };
  return { kind: "ended" };
}
