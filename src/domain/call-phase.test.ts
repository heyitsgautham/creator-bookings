import { describe, expect, it } from "vitest";
import { callPhase } from "./call-phase";

const now = new Date("2026-12-16T10:00:00Z");
const minutes = (n: number) => n * 60_000;
const startingIn = (ms: number) => ({ startsAt: new Date(now.getTime() + ms), minutes: 30 });

describe("callPhase", () => {
  it("is scheduled more than 10 minutes ahead", () => {
    expect(callPhase(startingIn(minutes(135)), now)).toEqual({ kind: "scheduled", startsIn: minutes(135) });
  });

  it("opens the join window at exactly 10 minutes", () => {
    expect(callPhase(startingIn(minutes(10)), now)).toEqual({ kind: "join-window", startsIn: minutes(10) });
  });

  it("is in the join window 8 minutes ahead", () => {
    expect(callPhase(startingIn(minutes(8)), now)).toEqual({ kind: "join-window", startsIn: minutes(8) });
  });

  it("is live from the start", () => {
    expect(callPhase(startingIn(0), now)).toEqual({ kind: "live", startedAgo: 0 });
  });

  it("is live 2 minutes after the start", () => {
    expect(callPhase(startingIn(-minutes(2)), now)).toEqual({ kind: "live", startedAgo: minutes(2) });
  });

  it("ends when the duration has passed", () => {
    expect(callPhase(startingIn(-minutes(30)), now)).toEqual({ kind: "ended" });
    expect(callPhase(startingIn(-minutes(90)), now)).toEqual({ kind: "ended" });
  });
});
