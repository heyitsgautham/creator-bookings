"use client";

import { useId, useState, type FormEvent } from "react";
import { signInWithEmail } from "@/client/auth-client";
import type { Email } from "@/domain/contact";
import { Button } from "@/ui/button";
import { EmailBar, PasswordField } from "@/ui/text-field";
import { BackButton, StepHeading } from "@/app/_auth-scene/card-parts";
import type { SignedInHome } from "./auth-step";

type PasswordStepProps = { email: Email; onBack: () => void; onForgot: () => void; onSignedIn: (home: SignedInHome) => void };

/** 3b: a returning creator's password. The right one lands on Bookings, which sends an unfinished profile on. */
export function PasswordStep({ email, onBack, onForgot, onSignedIn }: PasswordStepProps) {
  const headingId = useId();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || password === "") return;
    setPending(true);
    const result = await signInWithEmail(email, password);
    if (result.ok) return onSignedIn("/bookings");
    setPending(false);
    setError(result.error.code === "INVALID_EMAIL_OR_PASSWORD" ? "Incorrect password. Try again or reset it." : result.error.message);
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby={headingId} className="flex flex-col gap-6 p-6 sm:p-12">
      <BackButton onBack={onBack} />
      <EmailBar email={email} onEdit={onBack} />
      <StepHeading id={headingId} title="Enter your password">
        Welcome back! Enter your password to continue.
      </StepHeading>
      <div className="flex flex-col gap-2">
        <PasswordField
          label="Password"
          labelHidden
          gap={8}
          placeholder="Enter your password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
          error={error}
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onForgot}
            className="-mx-1.5 rounded-md px-1.5 text-16 font-semibold text-ink underline-offset-4 transition-colors hover:underline"
          >
            Forgot password?
          </button>
        </div>
      </div>
      <Button type="submit" size="lg" fullWidth disabled={password === ""} loading={pending}>
        Log In
      </Button>
    </form>
  );
}
