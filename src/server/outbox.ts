import "server-only";
import type { Email, IndianPhone } from "@/domain/contact";
import { canReceiveMail } from "@/domain/reserved-email";
import { serverEnv } from "./env";

/**
 * Who asked for a phone code, as the phone plugin sees it: a number with no account yet, the browser that
 * created the number's account, or any other browser.
 */
export type PhoneCodeRequester = "new-number" | "creating-browser" | "other-browser";

export type OutboxMessage =
  | { kind: "password-reset"; to: Email; resetUrl: string }
  | { kind: "phone-otp"; to: IndianPhone; code: string; requester: PhoneCodeRequester };

/** What the requesting browser shows in the demo toast. */
export type DemoDelivery = { kind: "password-reset"; resetUrl: string } | { kind: "phone-otp"; code: string };

export type DeliveryResult =
  | { kind: "emailed" }
  | { kind: "demo"; delivery: DemoDelivery }
  /** No channel reaches the recipient and this browser may not see it, so nothing left the server. */
  | { kind: "withheld" };

/**
 * The one place reset links and sign-in codes leave the server.
 *
 * A reset link for an address that can receive mail goes only by email, through Resend. One for a reserved
 * address such as aanya@example.com can never arrive, so with DEMO_DELIVERY=on it goes back to the browser.
 * No SMS provider exists, so with DEMO_DELIVERY=on a code goes back to the browser for a new number or to the
 * browser that created the number's account, and is withheld from every other browser.
 */
export async function deliver(message: OutboxMessage): Promise<DeliveryResult> {
  const env = serverEnv();
  switch (message.kind) {
    case "password-reset": {
      if (!canReceiveMail(message.to)) {
        return env.demoDelivery
          ? { kind: "demo", delivery: { kind: "password-reset", resetUrl: message.resetUrl } }
          : { kind: "withheld" };
      }
      if (!env.mail.enabled) throw new Error("No email provider is configured. Set RESEND_API_KEY and MAIL_FROM.");
      await sendResetEmail(message, env.mail);
      return { kind: "emailed" };
    }
    case "phone-otp": {
      if (!env.demoDelivery) throw new Error("No SMS provider is configured. Set DEMO_DELIVERY=on.");
      return message.requester === "other-browser"
        ? { kind: "withheld" }
        : { kind: "demo", delivery: { kind: "phone-otp", code: message.code } };
    }
    default: {
      const exhaustive: never = message;
      return exhaustive;
    }
  }
}

async function sendResetEmail(
  message: Extract<OutboxMessage, { kind: "password-reset" }>,
  mail: { apiKey: string; from: string },
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${mail.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: mail.from,
      to: [message.to],
      subject: "Reset your Creators.app password",
      text: `Someone asked to reset the password for this Creators.app account.\n\nSet a new password here, within the next hour:\n${message.resetUrl}\n\nIf it wasn't you, ignore this email and your password stays the same.`,
      html: `<p>Someone asked to reset the password for this Creators.app account.</p><p><a href="${encodeURI(message.resetUrl)}">Set a new password</a> within the next hour.</p><p>If it wasn't you, ignore this email and your password stays the same.</p>`,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Resend refused the reset email with status ${response.status}.`);
}
