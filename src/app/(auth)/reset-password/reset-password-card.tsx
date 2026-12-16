"use client";

import { useId, useState, type FormEvent } from "react";
import { AuthCard, AuthScene } from "@/app/_auth-scene/auth-scene";
import { StepHeading } from "@/app/_auth-scene/card-parts";
import { NewPasswordField, WEAK_PASSWORD, useNewPassword } from "@/app/_auth-scene/new-password-field";
import { resetPassword } from "@/client/auth-client";
import { ButtonLink } from "@/ui/button-link";
import { Button } from "@/ui/button";

type ResetState = { kind: "form"; token: string } | { kind: "done" } | { kind: "expired" };

/**
 * The page a reset link opens. The Figma never draws it, so it reuses the 3c card: a new password under the
 * same rule, then a way back to Log In. A missing, used or expired token says so instead of failing silently.
 */
export function ResetPasswordCard({ token }: { token: string | null }) {
  const [state, setState] = useState<ResetState>(token === null ? { kind: "expired" } : { kind: "form", token });

  return (
    <AuthScene veil="frosted" top="create-password">
      <AuthCard>
        <div key={state.kind} className="animate-[toast-fade_180ms_ease-out]">
          {state.kind === "form" ? (
            <NewPasswordForm token={state.token} onDone={setState} />
          ) : (
            <Outcome done={state.kind === "done"} />
          )}
        </div>
      </AuthCard>
    </AuthScene>
  );
}

function NewPasswordForm({ token, onDone }: { token: string; onDone: (state: ResetState) => void }) {
  const headingId = useId();
  const password = useNewPassword();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!password.strong) return password.setError(WEAK_PASSWORD);
    setPending(true);
    const result = await resetPassword(token, password.password);
    if (result.ok) return onDone({ kind: "done" });
    setPending(false);
    if (result.error.code === "INVALID_TOKEN") return onDone({ kind: "expired" });
    password.setError(result.error.code === "WEAK_PASSWORD" ? WEAK_PASSWORD : result.error.message);
  }

  return (
    <form noValidate onSubmit={submit} aria-labelledby={headingId} className="flex flex-col gap-6 p-6 sm:p-12">
      <StepHeading id={headingId} title="Set a new password">
        Choose a new password for your Creators.app account.
      </StepHeading>
      <NewPasswordField state={password} placeholder="Create a new password" />
      <Button type="submit" size="lg" fullWidth disabled={!password.strong} loading={pending}>
        Save Password
      </Button>
    </form>
  );
}

function Outcome({ done }: { done: boolean }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6 p-6 sm:p-12">
      <StepHeading id={headingId} title={done ? "Password updated" : "This reset link has expired"}>
        {done
          ? "Your old password no longer works. Log in with the new one."
          : "Reset links work once, for one hour. Ask for a new one from Log In."}
      </StepHeading>
      <ButtonLink href="/sign-in" size="lg" fullWidth replace>
        Back to Log In
      </ButtonLink>
    </section>
  );
}
