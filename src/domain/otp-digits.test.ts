import { describe, expect, it } from "vitest";
import { EMPTY_OTP, eraseDigit, enterDigits, otpCode, resendClock } from "./otp-digits";

const filled = (code: string) => enterDigits(EMPTY_OTP, 0, code).digits;

describe("enterDigits", () => {
  it("puts one typed digit in its box and moves focus to the next", () => {
    expect(enterDigits(EMPTY_OTP, 0, "4")).toEqual({ digits: ["4", "", "", "", "", ""], focus: 1 });
  });

  it("replaces the digit already in a box", () => {
    expect(enterDigits(filled("482916"), 2, "7").digits).toEqual(["4", "8", "7", "9", "1", "6"]);
  });

  it("fills every box from a pasted six-digit code and focuses the last", () => {
    expect(enterDigits(EMPTY_OTP, 0, "481926")).toEqual({ digits: ["4", "8", "1", "9", "2", "6"], focus: 5 });
  });

  it("fills from the box the paste lands in and drops what does not fit", () => {
    expect(enterDigits(EMPTY_OTP, 3, "12345").digits).toEqual(["", "", "", "1", "2", "3"]);
  });

  it("reads a pasted full code from the first box wherever it lands", () => {
    expect(enterDigits(EMPTY_OTP, 4, "481926").digits).toEqual(["4", "8", "1", "9", "2", "6"]);
  });

  it("ignores spaces, dashes and letters in a paste", () => {
    expect(enterDigits(EMPTY_OTP, 0, "481 926").digits).toEqual(["4", "8", "1", "9", "2", "6"]);
    expect(enterDigits(EMPTY_OTP, 0, "48-19-26").digits).toEqual(["4", "8", "1", "9", "2", "6"]);
  });

  it("changes nothing for input without digits", () => {
    expect(enterDigits(EMPTY_OTP, 2, "a")).toEqual({ digits: EMPTY_OTP, focus: 2 });
  });
});

describe("eraseDigit", () => {
  it("clears the focused box and keeps focus there", () => {
    expect(eraseDigit(filled("481926"), 3)).toEqual({ digits: ["4", "8", "1", "", "2", "6"], focus: 3 });
  });

  it("on an empty box clears the previous one and moves back", () => {
    const digits = enterDigits(EMPTY_OTP, 0, "48").digits;
    expect(eraseDigit(digits, 2)).toEqual({ digits: ["4", "", "", "", "", ""], focus: 1 });
  });

  it("stays on the first box", () => {
    expect(eraseDigit(EMPTY_OTP, 0)).toEqual({ digits: EMPTY_OTP, focus: 0 });
  });
});

describe("otpCode", () => {
  it("is the code once all six boxes hold a digit", () => {
    expect(otpCode(filled("481926"))).toBe("481926");
  });

  it("is null while a box is empty", () => {
    expect(otpCode(enterDigits(EMPTY_OTP, 0, "48192").digits)).toBeNull();
  });
});

describe("resendClock", () => {
  const now = new Date("2026-12-16T10:00:00Z");

  it("counts down in whole seconds, rounded up", () => {
    expect(resendClock(new Date("2026-12-16T10:00:30Z"), now)).toEqual({ kind: "wait", label: "00:30" });
    expect(resendClock(new Date("2026-12-16T10:00:04.2Z"), now)).toEqual({ kind: "wait", label: "00:05" });
  });

  it("shows minutes when the wait is longer", () => {
    expect(resendClock(new Date("2026-12-16T10:12:05Z"), now)).toEqual({ kind: "wait", label: "12:05" });
  });

  it("allows a resend once the time has passed", () => {
    expect(resendClock(now, now)).toEqual({ kind: "ready" });
    expect(resendClock(new Date("2026-12-16T09:59:00Z"), now)).toEqual({ kind: "ready" });
  });
});
