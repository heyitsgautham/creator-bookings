import { describe, expect, it } from "vitest";
import { activeUpcoming, openRequests, pastCalls, refundTotal } from "./booking-board";
import { callId, cancelled, declined, HOUR, MINUTE, requested, upcoming } from "./test-support/calls";

const now = new Date("2026-12-16T10:00:00Z");
const at = (ms: number) => new Date(now.getTime() + ms);

describe("openRequests", () => {
  it("lists unexpired requests, the most urgent first", () => {
    const rohan = requested({ id: "rohan", startsAt: at(4 * 24 * HOUR), requestedAt: at(-8 * HOUR) });
    const priya = requested({ id: "priya", startsAt: at(3 * 24 * HOUR), requestedAt: at(-26 * HOUR) });
    const expired = requested({ id: "old", startsAt: at(5 * 24 * HOUR), requestedAt: at(-49 * HOUR) });
    const call = upcoming({ id: "kabir", startsAt: at(2 * HOUR) });
    expect(openRequests([rohan, expired, call, priya], now).map((request) => request.id)).toEqual([callId("priya"), callId("rohan")]);
  });

  it("drops a request the moment its deadline passes", () => {
    const request = requested({ id: "priya", startsAt: at(5 * 24 * HOUR), requestedAt: at(-48 * HOUR) });
    expect(openRequests([request], now)).toEqual([]);
  });
});

describe("activeUpcoming", () => {
  it("keeps scheduled and live calls in start order and drops ended ones", () => {
    const live = upcoming({ id: "live", startsAt: at(-2 * MINUTE) });
    const later = upcoming({ id: "later", startsAt: at(2 * 24 * HOUR) });
    const soon = upcoming({ id: "soon", startsAt: at(8 * MINUTE) });
    const ended = upcoming({ id: "ended", startsAt: at(-3 * 24 * HOUR) });
    expect(activeUpcoming([later, ended, soon, live], now).map((call) => call.id)).toEqual([callId("live"), callId("soon"), callId("later")]);
  });

  it("ends a call when its length has passed", () => {
    expect(activeUpcoming([upcoming({ id: "a", startsAt: at(-30 * MINUTE), minutes: 30 })], now)).toEqual([]);
    expect(activeUpcoming([upcoming({ id: "a", startsAt: at(-29 * MINUTE), minutes: 30 })], now)).toHaveLength(1);
  });
});

describe("pastCalls", () => {
  it("collects finished, declined, cancelled and expired calls, newest first", () => {
    const completed = upcoming({ id: "arjun", startsAt: at(-3 * 24 * HOUR) });
    const gone = declined({ id: "priya", startsAt: at(3 * 24 * HOUR), refundedAt: at(-HOUR) });
    const off = cancelled({ id: "meera", startsAt: at(5 * 24 * HOUR), refundedAt: at(-HOUR) });
    const expired = requested({ id: "old", startsAt: at(-HOUR), requestedAt: at(-50 * HOUR) });
    const active = upcoming({ id: "kabir", startsAt: at(2 * HOUR) });
    const open = requested({ id: "rohan", startsAt: at(4 * 24 * HOUR), requestedAt: at(-8 * HOUR) });

    expect(pastCalls([completed, gone, off, expired, active, open], now).map((entry) => [entry.outcome, entry.call.id])).toEqual([
      ["cancelled", callId("meera")],
      ["declined", callId("priya")],
      ["expired", callId("old")],
      ["completed", callId("arjun")],
    ]);
  });
});

describe("refundTotal", () => {
  it("adds the prices of the calls being refunded", () => {
    const calls = [upcoming({ id: "a", startsAt: at(HOUR) }), upcoming({ id: "b", startsAt: at(2 * HOUR) })];
    expect(refundTotal(calls)).toBe(3000);
    expect(refundTotal([])).toBe(0);
  });
});
