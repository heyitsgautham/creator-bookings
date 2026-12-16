"use client";

import { useState } from "react";
import { signInWithGoogle } from "@/client/auth-client";
import { Button } from "@/ui/button";
import { useToast } from "@/ui/toast";
import { AppleLogo, GoogleLogo } from "@/app/_auth-scene/card-parts";

const socialClasses = "rounded-xl text-16 font-semibold gap-2.5";

/** Section B of 3a. Google signs in when this deployment has it configured; Apple is not offered in the demo. */
export function SocialButtons({ googleEnabled }: { googleEnabled: boolean }) {
  const toast = useToast();
  const [leaving, setLeaving] = useState(false);

  async function google() {
    if (!googleEnabled) {
      toast.show({ tone: "neutral", message: "Google sign-in isn't configured on this deployment." });
      return;
    }
    setLeaving(true);
    const result = await signInWithGoogle();
    if (!result.ok) {
      setLeaving(false);
      toast.show({ tone: "neutral", message: result.error.message });
    }
  }

  return (
    <div className="flex flex-col gap-3 px-6 pt-8 pb-10 sm:px-12 sm:pb-12">
      <Button variant="social" size="md" fullWidth className={socialClasses} leadingIcon={<GoogleLogo />} loading={leaving} onClick={google}>
        Sign in with Google
      </Button>
      <Button
        variant="social"
        size="md"
        fullWidth
        className={socialClasses}
        leadingIcon={<AppleLogo />}
        onClick={() => toast.show({ tone: "neutral", message: "Apple sign-in isn't available in this demo." })}
      >
        Sign in with Apple
      </Button>
    </div>
  );
}
