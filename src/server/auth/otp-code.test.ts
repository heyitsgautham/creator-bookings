import { describe, expect, it } from "vitest";
import { hashOtpCode, newOtpCode, otpCodeMatches } from "./otp-code";

const secret = "test-secret-that-is-at-least-32-characters";
const phone = "+919876543210";

describe("newOtpCode", () => {
  it("is six digits", () => {
    for (let i = 0; i < 50; i += 1) expect(newOtpCode()).toMatch(/^\d{6}$/);
  });
});

describe("otpCodeMatches", () => {
  const hash = hashOtpCode({ secret, phone, code: "042517" });

  it("never stores the code itself", () => {
    expect(hash).not.toContain("042517");
  });

  it("accepts the right code", () => {
    expect(otpCodeMatches({ secret, phone, code: "042517", hash })).toBe(true);
  });

  it("refuses a wrong code", () => {
    expect(otpCodeMatches({ secret, phone, code: "042518", hash })).toBe(false);
  });

  it("binds the code to its phone", () => {
    expect(otpCodeMatches({ secret, phone: "+919876543211", code: "042517", hash })).toBe(false);
  });

  it("depends on the secret", () => {
    expect(otpCodeMatches({ secret: `${secret}x`, phone, code: "042517", hash })).toBe(false);
  });
});
