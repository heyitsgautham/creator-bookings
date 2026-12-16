import { describe, expect, it } from "vitest";
import { respondByFor } from "./call";

const HOUR = 60 * 60_000;

describe("respondByFor", () => {
  const requestedAt = new Date("2026-12-16T10:00:00Z");

  it("gives 48 hours when the call is far away", () => {
    const startsAt = new Date(requestedAt.getTime() + 5 * 24 * HOUR);
    expect(respondByFor({ requestedAt, startsAt })).toEqual(new Date(requestedAt.getTime() + 48 * HOUR));
  });

  it("closes 2 hours before a call that comes sooner", () => {
    const startsAt = new Date(requestedAt.getTime() + 20 * HOUR);
    expect(respondByFor({ requestedAt, startsAt })).toEqual(new Date(requestedAt.getTime() + 18 * HOUR));
  });
});
