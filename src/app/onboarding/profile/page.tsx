import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScene } from "@/app/_auth-scene/auth-scene";
import { readAvatarDraft } from "@/server/profile";
import { requireUnfinishedProfile } from "@/server/session";
import { ProfileForm } from "./_form/profile-form";

export const metadata: Metadata = { title: "Complete your profile" };

/** 3f: profile completion over the blurred landing page. Creators who already finished go to Bookings. */
export default function ProfileCompletionPage() {
  return (
    <AuthScene veil="frosted" top="profile">
      <section
        aria-labelledby="profile-heading"
        className="flex w-full max-w-[440px] flex-col items-center gap-6 rounded-2xl border border-line bg-white px-6 py-10 shadow-raised sm:px-10 sm:py-12"
      >
        <h1 id="profile-heading" className="text-center font-inter text-28 font-bold text-ink-soft">
          Complete your profile
        </h1>
        <p className="text-center font-inter text-14 leading-[16.9px] text-ink-muted">This is how fans will see you.</p>
        <Suspense fallback={<div aria-hidden className="h-[405px] w-full" />}>
          <ProfileFormForCreator />
        </Suspense>
      </section>
    </AuthScene>
  );
}

async function ProfileFormForCreator() {
  const draft = await readAvatarDraft(await requireUnfinishedProfile());
  return <ProfileForm initialPhoto={draft === null ? null : `data:image/webp;base64,${draft.toString("base64")}`} />;
}
