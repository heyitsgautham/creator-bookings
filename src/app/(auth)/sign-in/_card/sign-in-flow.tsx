"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { AuthCard, AuthScene, type CardTop } from "@/app/_auth-scene/auth-scene";
import { START_WITH_EMAIL, type AuthStep, type SignedInHome } from "./auth-step";
import { CreateStep } from "./create-step";
import { OtpStep } from "./otp-step";
import { PasswordStep } from "./password-step";
import { ResetRequestStep, ResetSentStep } from "./reset-steps";
import { StartStep } from "./start-step";

function cardTop(step: AuthStep): CardTop {
  switch (step.kind) {
    case "start":
      return step.method === "email" ? "sign-in" : "sign-in-phone";
    case "password":
    case "reset-request":
    case "reset-sent":
      return "password";
    case "create":
      return "create-password";
    case "otp":
      return "otp";
    default: {
      const exhaustive: never = step;
      return exhaustive;
    }
  }
}

/**
 * The sign-in card: one state machine over 3a to 3e. The typed email and phone live here, so "Edit" and the back
 * arrow return to 3a with them kept.
 */
export function SignInFlow({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<AuthStep>(START_WITH_EMAIL);
  const [emailDraft, setEmailDraft] = useState("");
  const [phoneDraft, setPhoneDraft] = useState("");
  const signedIn = useRef(false);

  // Cache Components keeps this route in the document, hidden, after it navigates away. Once a creator has signed
  // in, the card forgets their email, phone, password and code as it hides, so it holds nothing of them and
  // opens on an empty 3a next time. useLayoutEffect's cleanup runs before the hide, so the reset never shows.
  useLayoutEffect(
    () => () => {
      if (!signedIn.current) return;
      signedIn.current = false;
      setStep(START_WITH_EMAIL);
      setEmailDraft("");
      setPhoneDraft("");
    },
    [],
  );

  function enter(home: SignedInHome) {
    signedIn.current = true;
    router.replace(home);
  }

  function renderStep() {
    switch (step.kind) {
      case "start":
        return (
          <StartStep
            method={step.method}
            onMethodChange={(method) => setStep({ kind: "start", method })}
            emailDraft={emailDraft}
            onEmailDraftChange={setEmailDraft}
            phoneDraft={phoneDraft}
            onPhoneDraftChange={setPhoneDraft}
            onEmailChecked={(email, status) => setStep({ kind: status === "exists" ? "password" : "create", email })}
            onCodeSent={(phone, resendAt) => setStep({ kind: "otp", phone, resendAt })}
            googleEnabled={googleEnabled}
          />
        );
      case "password":
        return (
          <PasswordStep
            email={step.email}
            onBack={() => setStep(START_WITH_EMAIL)}
            onForgot={() => setStep({ kind: "reset-request", email: step.email })}
            onSignedIn={enter}
          />
        );
      case "create":
        return <CreateStep email={step.email} onBack={() => setStep(START_WITH_EMAIL)} onSignedIn={enter} />;
      case "reset-request":
        return (
          <ResetRequestStep
            email={step.email}
            onBack={() => setStep({ kind: "password", email: step.email })}
            onEditEmail={() => setStep(START_WITH_EMAIL)}
            onSent={() => setStep({ kind: "reset-sent", email: step.email })}
          />
        );
      case "reset-sent":
        return (
          <ResetSentStep
            email={step.email}
            onBackToLogIn={() => setStep({ kind: "password", email: step.email })}
            onEditEmail={() => setStep(START_WITH_EMAIL)}
          />
        );
      case "otp":
        return (
          <OtpStep
            phone={step.phone}
            resendAt={step.resendAt}
            onBack={() => setStep({ kind: "start", method: "phone" })}
            onResent={(resendAt) => setStep({ ...step, resendAt })}
            onSignedIn={enter}
          />
        );
      default: {
        const exhaustive: never = step;
        return exhaustive;
      }
    }
  }

  const stepKey = step.kind === "start" ? `start-${step.method}` : step.kind;

  return (
    <AuthScene veil={step.kind === "start" ? "light" : "frosted"} top={cardTop(step)}>
      <AuthCard>
        <div key={stepKey} className="animate-[toast-fade_180ms_ease-out]">
          {renderStep()}
        </div>
      </AuthCard>
    </AuthScene>
  );
}
