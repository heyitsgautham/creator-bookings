"use client";

import { useId, useState, type FormEvent } from "react";
import { NewPasswordField, WEAK_PASSWORD, useNewPassword } from "@/app/_auth-scene/new-password-field";
import { signUpWithEmail } from "@/client/auth-client";
import type { Email } from "@/domain/contact";
import { Button } from "@/ui/button";
import { EmailBar } from "@/ui/text-field";
import { BackButton, StepHeading } from "@/app/_auth-scene/card-parts";
import type { SignedInHome } from "./auth-step";

type CreateStepProps = { email: Email; onBack: () => void; onSignedIn: (home: SignedInHome) => void };

/** 3c: a new creator's password. "Create Account" stays disabled until the rule passes. */
export function CreateStep({ email, onBack, onSignedIn }: CreateStepProps) {
  const headingId = useId();
  const password = useNewPassword();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!password.strong) return password.setError(WEAK_PASSWORD);
    setPending(true);
    const result = await signUpWithEmail(email, password.password);
    if (result.ok) return onSignedIn("/onboarding/profile");
    setPending(false);
    password.setError(result.error.code === "WEAK_PASSWORD" ? WEAK_PASSWORD : result.error.message);
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby={headingId} className="flex flex-col gap-6 p-6 sm:p-12">
      <BackButton onBack={onBack} />
      <EmailBar email={email} onEdit={onBack} />
      <StepHeading id={headingId} title="Create a password">
        You&apos;re creating a new Creators.app account.
      </StepHeading>
      <NewPasswordField state={password} placeholder="Create a password" />
      <Button type="submit" size="lg" fullWidth disabled={!password.strong} loading={pending}>
        Create Account
      </Button>
    </form>
  );
}
