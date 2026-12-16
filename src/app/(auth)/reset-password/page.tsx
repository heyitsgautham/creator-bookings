import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScene } from "@/app/_auth-scene/auth-scene";
import { ResetPasswordCard } from "./reset-password-card";

export const metadata: Metadata = { title: "Reset password" };

/** better-auth sends the reset link here as ?token=…, or as ?error=INVALID_TOKEN once it has expired. */
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<AuthScene veil="frosted" top="create-password">{null}</AuthScene>}>
      <ResetForLink searchParams={searchParams} />
    </Suspense>
  );
}

async function ResetForLink({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  return <ResetPasswordCard token={typeof token === "string" && token !== "" ? token : null} />;
}
