import { OTP_POLICY } from "./phone-otp-policy";

/** The six code boxes on 3e, one digit or "" each. Every function here keeps the length at six. */
export type OtpDigits = readonly string[];

/** Which box holds the caret after an edit. */
export type OtpEdit = { digits: OtpDigits; focus: number };

export const EMPTY_OTP: OtpDigits = Array.from({ length: OTP_POLICY.codeLength }, () => "");

const LAST = OTP_POLICY.codeLength - 1;

/**
 * Typing or pasting into box `index`. A whole code fills every box wherever it lands; shorter input fills
 * from that box onward. Anything that is not a digit is dropped, so "481 926" pastes as 481926.
 */
export function enterDigits(digits: OtpDigits, index: number, input: string): OtpEdit {
  const typed = input.replace(/\D/g, "");
  if (typed.length === 0) return { digits, focus: index };

  const start = typed.length === OTP_POLICY.codeLength ? 0 : index;
  const next = [...digits];
  const placed = typed.slice(0, OTP_POLICY.codeLength - start);
  [...placed].forEach((digit, offset) => {
    next[start + offset] = digit;
  });
  return { digits: next, focus: Math.min(start + placed.length, LAST) };
}

/** Backspace in box `index`: clears it, or when it is already empty clears the box before and moves there. */
export function eraseDigit(digits: OtpDigits, index: number): OtpEdit {
  const target = digits[index] === "" ? Math.max(index - 1, 0) : index;
  const next = [...digits];
  next[target] = "";
  return { digits: next, focus: target };
}

/** The six-digit code, once every box holds a digit. */
export function otpCode(digits: OtpDigits): string | null {
  const code = digits.join("");
  return /^\d+$/.test(code) && code.length === OTP_POLICY.codeLength ? code : null;
}

export type ResendClock = { kind: "wait"; label: string } | { kind: "ready" };

/** "Resend in 00:30" while the resend timer runs, in whole seconds rounded up. */
export function resendClock(resendAt: Date, now: Date): ResendClock {
  const seconds = Math.ceil((resendAt.getTime() - now.getTime()) / 1000);
  if (seconds <= 0) return { kind: "ready" };
  const pad = (value: number) => String(value).padStart(2, "0");
  return { kind: "wait", label: `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}` };
}
