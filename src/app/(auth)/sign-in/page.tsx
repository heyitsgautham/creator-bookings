import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { serverEnv } from "@/server/env";
import { signedInHome } from "@/server/session";
import { SignInFlow } from "./_card/sign-in-flow";

export const metadata: Metadata = { title: "Sign in" };

/** Sends a visitor who is already signed in to Bookings, or to profile completion while it is unfinished. */
async function RedirectSignedIn() {
  const home = await signedInHome();
  if (home !== null) redirect(home);
  return null;
}

/** 3a to 3e: the sign-in card over the blurred landing page. */
export default function SignInPage() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectSignedIn />
      </Suspense>
      <SignInFlow googleEnabled={serverEnv().google.enabled} />
    </>
  );
}
