import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { OTP_POLICY } from "@/domain/phone-otp-policy";

export function newOtpCode(): string {
  return String(randomInt(0, 10 ** OTP_POLICY.codeLength)).padStart(OTP_POLICY.codeLength, "0");
}

/** HMAC-SHA256 keyed by the auth secret, over phone and code, so a leaked row reveals neither. */
export function hashOtpCode(input: { secret: string; phone: string; code: string }): string {
  return createHmac("sha256", input.secret).update(`${input.phone}:${input.code}`).digest("base64url");
}

export function otpCodeMatches(input: { secret: string; phone: string; code: string; hash: string }): boolean {
  const expected = Buffer.from(input.hash, "base64url");
  const actual = Buffer.from(hashOtpCode(input), "base64url");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
