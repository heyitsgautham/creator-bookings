import { createAuthClient } from "better-auth/react";
import * as z from "zod";

/** better-auth's browser client, same origin. Use it for email sign-in and sign-up, Google, and sign-out. */
export const authClient = createAuthClient();

export type AuthError = { status: number; code: string; message: string };
export type AuthResult<Data> = { ok: true; data: Data } | { ok: false; error: AuthError };

const errorBody = z.object({ code: z.string().optional(), message: z.string().optional() });

function toAuthError(error: { status: number; statusText: string } & Record<string, unknown>): AuthError {
  const body = errorBody.safeParse(error);
  const code = error.status === 429 && !body.data?.code ? "RATE_LIMITED" : (body.data?.code ?? "UNKNOWN");
  const message =
    error.status === 429 && code === "RATE_LIMITED"
      ? "Too many attempts. Wait a minute and try again."
      : (body.data?.message ?? "Something went wrong. Try again.");
  return { status: error.status, code, message };
}

/** Calls one of our own auth endpoints and parses its answer, since the client has no types for them. */
async function post<Schema extends z.ZodType>(path: string, body: unknown, schema: Schema): Promise<AuthResult<z.output<Schema>>> {
  // A dropped connection rejects instead of answering, so it becomes an error the card can show.
  const response = await authClient.$fetch(path, { method: "POST", body }).catch(() => null);
  if (response === null) {
    return { ok: false, error: { status: 0, code: "NETWORK", message: "Can't reach Creators.app. Check your connection and try again." } };
  }
  if (response.error) return { ok: false, error: toAuthError(response.error) };
  const parsed = schema.safeParse(response.data);
  if (!parsed.success) return { ok: false, error: { status: 500, code: "BAD_RESPONSE", message: "Something went wrong. Try again." } };
  return { ok: true, data: parsed.data };
}

const otpDelivery = z.object({ kind: z.literal("phone-otp"), code: z.string() });
const resetDelivery = z.object({ kind: z.literal("password-reset"), resetUrl: z.string() });

/** 3a: does this email already have an account? Answers only "exists" or "new". */
export function checkEmail(email: string) {
  return post("/email-status", { email }, z.object({ status: z.enum(["exists", "new"]) }));
}

/**
 * 3a via phone: sends a six-digit code. demoCode is set only while DEMO_DELIVERY=on, and only for a new number or
 * in the browser that created the number's account. Any other browser gets the same answer with no code.
 */
export async function sendPhoneCode(phone: string) {
  // better-auth's client revives ISO date strings into Dates while parsing JSON, so accept either.
  const result = await post(
    "/phone-otp/send",
    { phone },
    z.object({ resendAt: z.union([z.date(), z.iso.datetime().transform((value) => new Date(value))]), demoDelivery: otpDelivery.nullable() }),
  );
  if (!result.ok) return result;
  return { ok: true as const, data: { resendAt: result.data.resendAt, demoCode: result.data.demoDelivery?.code ?? null } };
}

/** 3e: checks the code and signs the creator in, creating the account on their first code. */
export function verifyPhoneCode(phone: string, code: string) {
  return post("/phone-otp/verify", { phone, code }, z.object({ isNewUser: z.boolean() }));
}

const signedIn = z.object({});

/** 3b: signs in with email and password. A wrong password answers 401 with code INVALID_EMAIL_OR_PASSWORD. */
export function signInWithEmail(email: string, password: string) {
  return post("/sign-in/email", { email, password }, signedIn);
}

/** 3c: creates the account and signs it in. A password that breaks the rule answers 400 WEAK_PASSWORD. */
export function signUpWithEmail(email: string, password: string) {
  return post("/sign-up/email", { email, password, name: "" }, signedIn);
}

/** The reset link's page: sets a new password. An expired or used token answers 400 INVALID_TOKEN. */
export function resetPassword(token: string, newPassword: string) {
  return post("/reset-password", { token, newPassword }, signedIn);
}

/**
 * Ends the session, then loads the landing page as a new document. A client-side navigation would keep the
 * creator's pages hidden in this document, because Cache Components preserves the routes it leaves, so the
 * next person on this tab could reach them. It resolves only when sign-out fails.
 */
export async function signOutToLanding(): Promise<AuthResult<never>> {
  const result = await post("/sign-out", {}, z.object({}));
  if (!result.ok) return result;
  window.location.replace("/");
  return new Promise<never>(() => undefined);
}

/** Leaves for Google's consent screen. Only call it when the server has Google configured. */
export async function signInWithGoogle(): Promise<AuthResult<null>> {
  const { error } = await authClient.signIn.social({
    provider: "google",
    callbackURL: "/bookings",
    newUserCallbackURL: "/onboarding/profile",
    errorCallbackURL: "/sign-in",
  });
  return error ? { ok: false, error: toAuthError(error) } : { ok: true, data: null };
}

/**
 * 3b recovery: asks for a reset link. demoResetUrl is set only while DEMO_DELIVERY=on, for an account whose address
 * can't receive mail. Every other address gets the email and nothing more here.
 */
export async function requestPasswordReset(email: string, redirectTo: string) {
  const result = await post(
    "/request-password-reset",
    { email, redirectTo },
    z.object({ demoDelivery: resetDelivery.optional() }),
  );
  if (!result.ok) return result;
  return { ok: true as const, data: { demoResetUrl: result.data.demoDelivery?.resetUrl ?? null } };
}
