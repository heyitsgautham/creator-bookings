/** The clock states a reviewer can jump Kabir's seeded call to, named after their frames. */
export const DEMO_STATES = [
  { id: "c1", label: "Next call in 2h 15m", minutesFromNow: 135 },
  { id: "c48", label: "Call starts in 8 min", minutesFromNow: 8 },
  { id: "c50", label: "Call started 2 min ago", minutesFromNow: -2 },
] as const;

export type DemoState = (typeof DEMO_STATES)[number]["id"];

export const DEMO_STATE_IDS = ["c1", "c48", "c50"] as const satisfies readonly DemoState[];

export function parseDemoState(value: string): DemoState | null {
  return DEMO_STATES.find((state) => state.id === value)?.id ?? null;
}

export function demoCallStart(state: DemoState, now: Date): Date {
  const minutes = DEMO_STATES.find((candidate) => candidate.id === state)?.minutesFromNow ?? 0;
  return new Date(now.getTime() + minutes * 60_000);
}
