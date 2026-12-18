"use client";

import { useId, useState } from "react";
import { requestPasswordReset } from "@/client/auth-client";
import type { Email } from "@/domain/contact";
import { Button } from "@/ui/button";
import { EmailBar } from "@/ui/text-field";
import { useToast } from "@/ui/toast";
import { BackButton, StepHeading } from "@/app/_auth-scene/card-parts";
import { showDemoResetLink, showResetEmailSent } from "./demo-toasts";

const RESET_PAGE = "/reset-password";

/** Asks for a reset link, shows the demo link when there is one, and reports whether it went out. */
function useResetLink(email: Email) {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function send(): Promise<boolean> {
    setPending(true);
    const result = await requestPasswordReset(email, RESET_PAGE);
    setPending(false);
    if (!result.ok) {
      toast.show({ tone: "neutral", message: result.error.message });
      return false;
    }
    if (result.data.demoResetUrl !== null) showDemoResetLink(toast, result.data.demoResetUrl);
    else showResetEmailSent(toast, email);
    return true;
  }

  return { send, pending };
}

type ResetRequestProps = { email: Email; onBack: () => void; onEditEmail: () => void; onSent: () => void };

/** 3b recovery 1: "Reset your password" for the email above. */
export function ResetRequestStep({ email, onBack, onEditEmail, onSent }: ResetRequestProps) {
  const headingId = useId();
  const reset = useResetLink(email);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6 p-6 sm:p-12">
      <BackButton onBack={onBack} />
      <EmailBar email={email} onEdit={onEditEmail} />
      <StepHeading id={headingId} title="Reset your password">
        We&apos;ll send a reset link to the email above.
      </StepHeading>
      <Button size="lg" fullWidth loading={reset.pending} onClick={async () => (await reset.send()) && onSent()}>
        Send Reset Link
      </Button>
    </section>
  );
}

type ResetSentProps = { email: Email; onBackToLogIn: () => void; onEditEmail: () => void };

/** 3b recovery 2: "Check your inbox", with a resend that sends a fresh link. */
export function ResetSentStep({ email, onBackToLogIn, onEditEmail }: ResetSentProps) {
  const headingId = useId();
  const reset = useResetLink(email);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6 p-6 sm:p-12">
      <BackButton onBack={onBackToLogIn} />
      <EmailBar email={email} onEdit={onEditEmail} />
      <StepHeading id={headingId} title="Check your inbox">
        We&apos;ve sent a password reset link to {email}.
      </StepHeading>
      <Button size="lg" fullWidth onClick={onBackToLogIn}>
        Back to Log In
      </Button>
      <p className="font-inter text-13 leading-[15.7px] text-ink-subtle">
        Didn&apos;t get it?{" "}
        <button
          type="button"
          disabled={reset.pending}
          onClick={() => void reset.send()}
          className="rounded-sm underline-offset-2 transition-colors hover:text-ink-soft hover:underline disabled:cursor-progress"
        >
          Resend link
        </button>
      </p>
    </section>
  );
}
