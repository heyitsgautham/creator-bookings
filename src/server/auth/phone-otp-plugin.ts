import "server-only";
import { defineErrorCodes, type BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import * as z from "zod";
import { parseIndianPhone, type IndianPhone } from "@/domain/contact";
import { OTP_POLICY, decideOtpSend } from "@/domain/phone-otp-policy";
import { db } from "../db/client";
import { phoneOtp, user } from "../db/schema";
import { serverEnv } from "../env";
import { deliver } from "../outbox";
import { hashOtpCode, newOtpCode, otpCodeMatches } from "./otp-code";
import { placeholderEmailFor } from "./phone-identity";

export const PHONE_OTP_ERROR_CODES = defineErrorCodes({
  INVALID_PHONE: "Enter a valid Indian mobile number.",
  OTP_RESEND_WAIT: "Please wait before asking for another code.",
  OTP_NOT_FOUND: "That code has expired. Ask for a new one.",
  INVALID_OTP: "That code didn't match. Try again.",
  OTP_TOO_MANY_ATTEMPTS: "Too many wrong codes. Ask for a new one.",
});

const phoneField = z.string().max(32);

function parsePhoneOrThrow(input: string): IndianPhone {
  const phone = parseIndianPhone(input);
  if (phone === null) throw APIError.from("BAD_REQUEST", PHONE_OTP_ERROR_CODES.INVALID_PHONE);
  return phone;
}

/** Issues a code, or refuses while the resend timer or the hourly cap for that phone is running. */
const sendCode = createAuthEndpoint(
  "/phone-otp/send",
  { method: "POST", body: z.object({ phone: phoneField }) },
  async (ctx) => {
    const phone = parsePhoneOrThrow(ctx.body.phone);
    const now = new Date();
    const code = newOtpCode();

    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select().from(phoneOtp).where(eq(phoneOtp.phone, phone)).for("update");
      const decision = decideOtpSend({
        history: row
          ? { lastSentAt: row.lastSentAt, window: { startedAt: row.windowStartedAt, sends: row.windowSends } }
          : null,
        now,
      });
      if (decision.kind === "wait") return decision;

      const values = {
        codeHash: hashOtpCode({ secret: serverEnv().authSecret, phone, code }),
        expiresAt: new Date(now.getTime() + OTP_POLICY.codeTtlMs),
        attempts: 0,
        lastSentAt: now,
        windowStartedAt: decision.window.startedAt,
        windowSends: decision.window.sends,
      };
      await tx
        .insert(phoneOtp)
        .values({ phone, ...values })
        .onConflictDoUpdate({ target: phoneOtp.phone, set: values });
      return { kind: "sent" as const, delivery: await deliver({ kind: "phone-otp", to: phone, code }) };
    });

    if (result.kind === "wait") {
      throw APIError.from("TOO_MANY_REQUESTS", PHONE_OTP_ERROR_CODES.OTP_RESEND_WAIT);
    }
    return ctx.json({
      status: "sent" as const,
      resendAt: new Date(now.getTime() + OTP_POLICY.resendAfterMs).toISOString(),
      demoDelivery: result.delivery.kind === "demo" ? result.delivery.delivery : null,
    });
  },
);

/** Spends one attempt atomically, then signs the creator in, creating the account on a first verify. */
const verifyCode = createAuthEndpoint(
  "/phone-otp/verify",
  { method: "POST", body: z.object({ phone: phoneField, code: z.string().max(12) }) },
  async (ctx) => {
    const phone = parsePhoneOrThrow(ctx.body.phone);
    const code = ctx.body.code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) throw APIError.from("BAD_REQUEST", PHONE_OTP_ERROR_CODES.INVALID_OTP);

    const now = new Date();
    const [attempt] = await db
      .update(phoneOtp)
      .set({ attempts: sql`${phoneOtp.attempts} + 1` })
      .where(
        and(eq(phoneOtp.phone, phone), lt(phoneOtp.attempts, OTP_POLICY.maxAttempts), gt(phoneOtp.expiresAt, now)),
      )
      .returning({ codeHash: phoneOtp.codeHash });

    if (!attempt) {
      const [row] = await db
        .select({ attempts: phoneOtp.attempts, expiresAt: phoneOtp.expiresAt })
        .from(phoneOtp)
        .where(eq(phoneOtp.phone, phone));
      const exhausted = row !== undefined && row.expiresAt > now && row.attempts >= OTP_POLICY.maxAttempts;
      throw exhausted
        ? APIError.from("TOO_MANY_REQUESTS", PHONE_OTP_ERROR_CODES.OTP_TOO_MANY_ATTEMPTS)
        : APIError.from("BAD_REQUEST", PHONE_OTP_ERROR_CODES.OTP_NOT_FOUND);
    }

    if (!otpCodeMatches({ secret: serverEnv().authSecret, phone, code, hash: attempt.codeHash })) {
      throw APIError.from("BAD_REQUEST", PHONE_OTP_ERROR_CODES.INVALID_OTP);
    }

    const consumed = await db
      .delete(phoneOtp)
      .where(and(eq(phoneOtp.phone, phone), eq(phoneOtp.codeHash, attempt.codeHash)))
      .returning({ phone: phoneOtp.phone });
    if (consumed.length === 0) throw APIError.from("BAD_REQUEST", PHONE_OTP_ERROR_CODES.OTP_NOT_FOUND);

    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.phoneNumber, phone));
    const signedInUser = existing
      ? await ctx.context.internalAdapter.findUserById(existing.id)
      : await ctx.context.internalAdapter.createUser(
          { email: placeholderEmailFor(phone), emailVerified: false, name: "", phoneNumber: phone },
          { method: "phone-number" },
        );
    if (!signedInUser) throw APIError.fromStatus("INTERNAL_SERVER_ERROR");

    const session = await ctx.context.internalAdapter.createSession(signedInUser.id);
    await setSessionCookie(ctx, { session, user: signedInUser });
    return ctx.json({ status: "verified" as const, isNewUser: !existing });
  },
);

/**
 * Phone sign-in by six-digit code. better-auth ships a phone plugin, but it stores codes in plain text;
 * this one stores only an HMAC, expires codes after 5 minutes, allows 5 attempts, and limits sends per
 * phone here and per IP through the auth rate limiter.
 */
export function phoneOtpPlugin() {
  return {
    id: "phone-otp",
    endpoints: { sendPhoneOtp: sendCode, verifyPhoneOtp: verifyCode },
    schema: {
      user: {
        fields: {
          phoneNumber: { type: "string", required: false, unique: true, input: false, returned: true },
        },
      },
    },
    rateLimit: [
      { pathMatcher: (path) => path === "/phone-otp/send", window: 60, max: 3 },
      { pathMatcher: (path) => path === "/phone-otp/verify", window: 60, max: 10 },
    ],
    $ERROR_CODES: PHONE_OTP_ERROR_CODES,
  } satisfies BetterAuthPlugin;
}
