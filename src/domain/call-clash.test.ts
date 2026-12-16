import { describe, expect, it } from "vitest";
import { clashingCall } from "./call-clash";

/** Friday 18 Dec 2026, 10:00 IST. */
const tenAm = new Date("2026-12-18T04:30:00Z");
const at = (minutesAfterTen: number) => new Date(tenAm.getTime() + minutesAfterTen * 60_000);

const isha = { name: "Isha", startsAt: tenAm, minutes: 30 };

describe("clashingCall", () => {
  it("finds a booked call at the same time", () => {
    expect(clashingCall({ request: { startsAt: tenAm, minutes: 30 }, booked: [isha], breakMinutes: 0 })).toBe(isha);
  });

  it("finds a booked call that only partly overlaps", () => {
    expect(clashingCall({ request: { startsAt: at(15), minutes: 30 }, booked: [isha], breakMinutes: 0 })).toBe(isha);
    expect(clashingCall({ request: { startsAt: at(-15), minutes: 30 }, booked: [isha], breakMinutes: 0 })).toBe(isha);
  });

  it("finds a booked call inside a longer request", () => {
    const short = { name: "Dev", startsAt: at(10), minutes: 15 };
    expect(clashingCall({ request: { startsAt: tenAm, minutes: 60 }, booked: [short], breakMinutes: 0 })).toBe(short);
  });

  it("lets calls touch end to start when there is no break", () => {
    expect(clashingCall({ request: { startsAt: at(30), minutes: 30 }, booked: [isha], breakMinutes: 0 })).toBeNull();
    expect(clashingCall({ request: { startsAt: at(-30), minutes: 30 }, booked: [isha], breakMinutes: 0 })).toBeNull();
  });

  it("keeps the creator's break clear after and before a booked call", () => {
    expect(clashingCall({ request: { startsAt: at(30), minutes: 30 }, booked: [isha], breakMinutes: 15 })).toBe(isha);
    expect(clashingCall({ request: { startsAt: at(44), minutes: 30 }, booked: [isha], breakMinutes: 15 })).toBe(isha);
    expect(clashingCall({ request: { startsAt: at(45), minutes: 30 }, booked: [isha], breakMinutes: 15 })).toBeNull();
    expect(clashingCall({ request: { startsAt: at(-40), minutes: 30 }, booked: [isha], breakMinutes: 15 })).toBe(isha);
    expect(clashingCall({ request: { startsAt: at(-45), minutes: 30 }, booked: [isha], breakMinutes: 15 })).toBeNull();
  });

  it("returns the earliest clash when several booked calls collide", () => {
    const later = { name: "Tara", startsAt: at(40), minutes: 15 };
    expect(clashingCall({ request: { startsAt: at(20), minutes: 30 }, booked: [later, isha], breakMinutes: 0 })).toBe(isha);
  });

  it("returns null with nothing booked", () => {
    expect(clashingCall({ request: { startsAt: tenAm, minutes: 30 }, booked: [], breakMinutes: 15 })).toBeNull();
  });
});
