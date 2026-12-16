/** Limits for sign-in codes sent to a phone. The IP limits live in the auth rate limiter. */
export const OTP_POLICY = {
  codeLength: 6,
  codeTtlMs: 5 * 60_000,
  maxAttempts: 5,
  resendAfterMs: 30_000,
  sendWindowMs: 60 * 60_000,
  maxSendsPerWindow: 5,
} as const;

export type OtpSendWindow = { startedAt: Date; sends: number };
export type OtpSendHistory = { lastSentAt: Date; window: OtpSendWindow };

export type OtpSendDecision = { kind: "send"; window: OtpSendWindow } | { kind: "wait"; retryAt: Date };

export function decideOtpSend(input: { history: OtpSendHistory | null; now: Date }): OtpSendDecision {
  const { history, now } = input;
  const fresh: OtpSendDecision = { kind: "send", window: { startedAt: now, sends: 1 } };
  if (history === null) return fresh;

  const resendAt = new Date(history.lastSentAt.getTime() + OTP_POLICY.resendAfterMs);
  if (now < resendAt) return { kind: "wait", retryAt: resendAt };

  const windowEndsAt = new Date(history.window.startedAt.getTime() + OTP_POLICY.sendWindowMs);
  if (now >= windowEndsAt) return fresh;
  if (history.window.sends >= OTP_POLICY.maxSendsPerWindow) return { kind: "wait", retryAt: windowEndsAt };
  return { kind: "send", window: { startedAt: history.window.startedAt, sends: history.window.sends + 1 } };
}
