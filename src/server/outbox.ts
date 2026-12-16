import "server-only";
import type { Email, IndianPhone } from "@/domain/contact";
import { serverEnv } from "./env";

export type OutboxMessage =
  | { kind: "password-reset"; to: Email; resetUrl: string }
  | { kind: "phone-otp"; to: IndianPhone; code: string };

/** What the requesting browser shows in the demo toast, on top of or instead of a real email or SMS. */
export type DemoDelivery = { kind: "password-reset"; resetUrl: string } | { kind: "phone-otp"; code: string };

export type DeliveryResult = { kind: "sent" } | { kind: "demo"; delivery: DemoDelivery };

/**
 * The one place reset links and sign-in codes leave the server.
 * Reset links are emailed through Resend when RESEND_API_KEY and MAIL_FROM are set. No SMS provider exists,
 * so sign-in codes reach a person only through demo delivery.
 * With DEMO_DELIVERY=on the message also goes back to the browser that asked for it, which lets anyone who
 * knows an email or phone number reach that demo account. With no channel at all this refuses rather than
 * pretending to send.
 */
export async function deliver(message: OutboxMessage): Promise<DeliveryResult> {
  const env = serverEnv();
  let emailed = false;
  if (message.kind === "password-reset" && env.mail.enabled) {
    // A refused email (Resend rejects reserved domains like example.com) must not cost the demo link.
    // With demo delivery off the error propagates, because then email is the only channel.
    try {
      await sendResetEmail(message, env.mail);
      emailed = true;
    } catch (error) {
      if (!env.demoDelivery) throw error;
      console.error(JSON.stringify({ event: "reset_email_failed", reason: String(error) }));
    }
  }

  if (env.demoDelivery) return { kind: "demo", delivery: demoOf(message) };
  if (emailed) return { kind: "sent" };
  throw new Error(`No ${message.kind === "phone-otp" ? "SMS" : "email"} provider is configured. Set DEMO_DELIVERY=on.`);
}

function demoOf(message: OutboxMessage): DemoDelivery {
  switch (message.kind) {
    case "password-reset":
      return { kind: "password-reset", resetUrl: message.resetUrl };
    case "phone-otp":
      return { kind: "phone-otp", code: message.code };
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
