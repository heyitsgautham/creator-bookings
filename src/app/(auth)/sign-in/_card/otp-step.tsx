"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { sendPhoneCode, verifyPhoneCode } from "@/client/auth-client";
import { formatIndianPhone, type IndianPhone } from "@/domain/contact";
import { EMPTY_OTP, otpCode, resendClock, type OtpDigits } from "@/domain/otp-digits";
import { Button } from "@/ui/button";
import { cx } from "@/ui/cx";
import { FieldError } from "@/ui/field-error";
import { useToast } from "@/ui/toast";
import { BackButton, StepHeading } from "@/app/_auth-scene/card-parts";
import type { SignedInHome } from "./auth-step";
import { showDemoCode } from "./demo-toasts";
import { OtpBoxes } from "./otp-boxes";

type OtpStepProps = {
  phone: IndianPhone;
  resendAt: Date;
  onBack: () => void;
  onResent: (resendAt: Date) => void;
  onSignedIn: (home: SignedInHome) => void;
};

/** Ticks twice a second so the resend timer reads true. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 500);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** 3e: six boxes, a 30-second resend timer and Verify. A new number goes on to profile completion. */
export function OtpStep({ phone, resendAt, onBack, onResent, onSignedIn }: OtpStepProps) {
  const toast = useToast();
  const headingId = useId();
  const errorId = useId();
  const now = useNow();
  const [digits, setDigits] = useState<OtpDigits>(EMPTY_OTP);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const code = otpCode(digits);
  const clock = resendClock(resendAt, now);

  // The demo code toast belongs to this step, so it closes once the creator leaves it, whether signed in or gone back.
  useEffect(() => toast.dismiss, [toast]);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (verifying || code === null) return;
    setVerifying(true);
    const result = await verifyPhoneCode(phone, code);
    if (result.ok) {
      toast.dismiss();
      return onSignedIn(result.data.isNewUser ? "/onboarding/profile" : "/bookings");
    }
    setVerifying(false);
    setError(result.error.message);
  }

  async function resend() {
    setResending(true);
    const result = await sendPhoneCode(phone);
    setResending(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    if (result.data.demoCode !== null) showDemoCode(toast, result.data.demoCode);
    setDigits(EMPTY_OTP);
    setError(null);
    onResent(result.data.resendAt);
  }

  return (
    <form noValidate onSubmit={verify} className="flex flex-col gap-6 p-6 sm:p-12">
      <BackButton onBack={onBack} />
      <StepHeading id={headingId} title="Enter verification code">
        We sent a 6-digit code to {formatIndianPhone(phone)}.
      </StepHeading>
      <OtpBoxes
        digits={digits}
        onChange={(next) => {
          setDigits(next);
          setError(null);
        }}
        invalid={error !== null}
        labelledBy={headingId}
        describedBy={error === null ? undefined : errorId}
      />
      {error === null ? null : <FieldError id={errorId}>{error}</FieldError>}
      <p className="flex justify-center gap-1 text-12 leading-4 text-ink-muted">
        <span>Didn&apos;t get a code?</span>
        <button
          type="button"
          onClick={() => void resend()}
          disabled={clock.kind === "wait" || resending}
          className={cx(
            "rounded-sm text-ink-soft tabular-nums",
            clock.kind === "ready" && "font-semibold text-ink underline-offset-2 hover:underline",
            resending && "cursor-progress",
          )}
        >
          {clock.kind === "wait" ? `Resend in ${clock.label}` : "Resend"}
        </button>
      </p>
      <Button type="submit" size="lg" fullWidth disabled={code === null} loading={verifying}>
        Verify
      </Button>
    </form>
  );
}
