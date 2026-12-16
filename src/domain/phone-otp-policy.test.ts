import { describe, expect, it } from "vitest";
import { OTP_POLICY, decideOtpSend } from "./phone-otp-policy";

const now = new Date("2026-12-16T10:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);
const SECOND = 1_000;
const MINUTE = 60 * SECOND;

describe("decideOtpSend", () => {
  it("allows the first code for a phone", () => {
    expect(decideOtpSend({ history: null, now })).toEqual({ kind: "send", window: { startedAt: now, sends: 1 } });
  });

  it("makes the creator wait out the resend timer", () => {
    expect(
      decideOtpSend({ history: { lastSentAt: ago(10 * SECOND), window: { startedAt: ago(10 * SECOND), sends: 1 } }, now }),
    ).toEqual({ kind: "wait", retryAt: new Date(now.getTime() + 20 * SECOND) });
  });

  it("counts a resend inside the hourly window", () => {
    const startedAt = ago(5 * MINUTE);
    expect(decideOtpSend({ history: { lastSentAt: ago(MINUTE), window: { startedAt, sends: 2 } }, now })).toEqual({
      kind: "send",
      window: { startedAt, sends: 3 },
    });
  });

  it("blocks a phone that used up its hourly sends", () => {
    const startedAt = ago(20 * MINUTE);
    expect(
      decideOtpSend({
        history: { lastSentAt: ago(MINUTE), window: { startedAt, sends: OTP_POLICY.maxSendsPerWindow } },
        now,
      }),
    ).toEqual({ kind: "wait", retryAt: new Date(startedAt.getTime() + OTP_POLICY.sendWindowMs) });
  });

  it("starts a fresh window after an hour", () => {
    expect(
      decideOtpSend({
        history: { lastSentAt: ago(61 * MINUTE), window: { startedAt: ago(61 * MINUTE), sends: 5 } },
        now,
      }),
    ).toEqual({ kind: "send", window: { startedAt: now, sends: 1 } });
  });
});
