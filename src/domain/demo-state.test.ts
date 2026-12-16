import { describe, expect, it } from "vitest";
import { DEMO_STATES, demoCallStart, parseDemoState } from "./demo-state";

const now = new Date("2026-12-16T10:00:00Z");
const minutes = (n: number) => new Date(now.getTime() + n * 60_000);

describe("demoCallStart", () => {
  it.each([
    ["c1", minutes(135)],
    ["c48", minutes(8)],
    ["c50", minutes(-2)],
  ] as const)("moves the call for %s", (state, startsAt) => {
    expect(demoCallStart(state, now)).toEqual(startsAt);
  });
});

describe("parseDemoState", () => {
  it("accepts every listed state", () => {
    expect(DEMO_STATES.map((state) => parseDemoState(state.id))).toEqual(["c1", "c48", "c50"]);
  });

  it("rejects anything else", () => {
    expect(parseDemoState("c99")).toBeNull();
  });
});
