"use client";

import { DeviceMobile, Envelope } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { checkEmail, sendPhoneCode } from "@/client/auth-client";
import { parseEmail, parseIndianPhone, type Email, type IndianPhone } from "@/domain/contact";
import { Button } from "@/ui/button";
import { TextField } from "@/ui/text-field";
import { useToast } from "@/ui/toast";
import { BrandMark } from "@/app/_auth-scene/card-parts";
import { showDemoCode } from "./demo-toasts";
import { SocialButtons } from "./social-buttons";

type StartStepProps = {
  method: "email" | "phone";
  onMethodChange: (method: "email" | "phone") => void;
  emailDraft: string;
  onEmailDraftChange: (value: string) => void;
  phoneDraft: string;
  onPhoneDraftChange: (value: string) => void;
  onEmailChecked: (email: Email, status: "exists" | "new") => void;
  onCodeSent: (phone: IndianPhone, resendAt: Date) => void;
  googleEnabled: boolean;
};

/** 3a and 3a via phone: welcome, one field, and Google and Apple under a divider for email. */
export function StartStep(props: StartStepProps) {
  const { method, onMethodChange, googleEnabled } = props;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const toast = useToast();

  const draft = method === "email" ? props.emailDraft : props.phoneDraft;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (method === "email") {
      const email = parseEmail(props.emailDraft);
      if (email === null) return setError("Please enter a valid email address.");
      setPending(true);
      const result = await checkEmail(email);
      setPending(false);
      if (!result.ok) return setError(result.error.message);
      props.onEmailChecked(email, result.data.status);
    } else {
      const phone = parseIndianPhone(props.phoneDraft);
      if (phone === null) return setError("Enter a valid Indian mobile number.");
      setPending(true);
      const result = await sendPhoneCode(phone);
      setPending(false);
      if (!result.ok) return setError(result.error.message);
      if (result.data.demoCode !== null) showDemoCode(toast, result.data.demoCode);
      props.onCodeSent(phone, result.data.resendAt);
    }
  }

  function switchMethod() {
    setError(null);
    onMethodChange(method === "email" ? "phone" : "email");
  }

  const ToggleIcon = method === "email" ? DeviceMobile : Envelope;

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col items-center gap-6 px-6 pt-10 pb-8 sm:px-12 sm:pt-12">
        <BrandMark />
        <div className="flex w-full flex-col gap-1 text-center">
          <h1 className="text-20 font-semibold text-ink-soft">Welcome to Creators.app</h1>
          <p className="text-16 text-ink-muted">Please sign in or sign up below.</p>
        </div>
        <TextField
          key={method}
          className="w-full"
          gap={24}
          label={method === "email" ? "Email" : "Mobile number"}
          labelAccessory={
            <button
              type="button"
              onClick={switchMethod}
              className="-mx-1.5 -my-1 flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-16 font-semibold text-ink-muted transition-colors duration-150 hover:bg-surface-cool hover:text-ink-soft"
            >
              <ToggleIcon size={16} className="text-ink-soft" aria-hidden />
              {method === "email" ? "Use Mobile Number" : "Use Email"}
            </button>
          }
          type={method === "email" ? "email" : "tel"}
          inputMode={method === "email" ? "email" : "tel"}
          autoComplete={method === "email" ? "email" : "tel"}
          placeholder={method === "email" ? "you@email.com" : "+91 00000 00000"}
          value={draft}
          onChange={(event) => {
            setError(null);
            (method === "email" ? props.onEmailDraftChange : props.onPhoneDraftChange)(event.target.value);
          }}
          error={error}
          autoFocus
        />
        <Button type="submit" size="lg" fullWidth disabled={draft.trim() === ""} loading={pending}>
          {method === "email" ? "Continue with Email" : "Send Code"}
        </Button>
      </form>
      <div aria-hidden className="h-px bg-surface-mist" />
      {method === "email" ? <SocialButtons googleEnabled={googleEnabled} /> : null}
    </>
  );
}
