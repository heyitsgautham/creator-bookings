import { describe, expect, it } from "vitest";
import { respondByLabel, startedAgoLabel, startsInLabel, timeUntilLabel } from "./countdown";

const now = new Date("2026-12-16T10:00:00Z");
const at = (ms: number) => new Date(now.getTime() + ms);
const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

describe("respondByLabel", () => {
  it.each([
    [22 * HOUR, "Respond in 22h"],
    [40 * HOUR, "Respond in 40h"],
    [21 * HOUR + 57 * MINUTE, "Respond in 22h"],
    [21 * HOUR + 20 * MINUTE, "Respond in 21h"],
    [45 * MINUTE, "Respond in 45 min"],
    [-MINUTE, "Expired"],
  ])("labels %i ms ahead as %s", (ms, label) => {
    expect(respondByLabel(at(ms), now)).toBe(label);
  });
});

describe("startsInLabel", () => {
  it.each([
    [2 * HOUR + 15 * MINUTE, "Starts in 2h 15m"],
    [2 * HOUR + 15 * MINUTE - 500, "Starts in 2h 15m"],
    [8 * MINUTE, "Starts in 8 min"],
    [8 * MINUTE - SECOND, "Starts in 8 min"],
    [3 * HOUR, "Starts in 3h"],
    [2 * 24 * HOUR + 4 * HOUR, "Starts in 2d 4h"],
  ])("labels %i ms ahead as %s", (ms, label) => {
    expect(startsInLabel(at(ms), now)).toBe(label);
  });
});

describe("timeUntilLabel", () => {
  it("drops the verb for the next call card", () => {
    expect(timeUntilLabel(at(2 * HOUR + 15 * MINUTE), now)).toBe("in 2h 15m");
  });
});

describe("startedAgoLabel", () => {
  it.each([
    [2 * MINUTE, "Started 2 min ago"],
    [2 * MINUTE + 40 * SECOND, "Started 2 min ago"],
    [20 * SECOND, "Started just now"],
    [90 * MINUTE, "Started 1h ago"],
  ])("labels %i ms ago as %s", (ms, label) => {
    expect(startedAgoLabel(at(-ms), now)).toBe(label);
  });
});
