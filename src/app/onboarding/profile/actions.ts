"use server";

import { redirect } from "next/navigation";
import * as z from "zod";
import { AVATAR_LIMITS, isWebp } from "@/domain/avatar-file";
import { checkUsername, type Username } from "@/domain/username";
import { moveNextCall } from "@/server/demo-states";
import { completeProfile, saveAvatarDraft, usernameAvailability } from "@/server/profile";
import { requireSignedIn } from "@/server/session";

const NAME_MAX = 50;
const name = z.string().trim().min(1).max(NAME_MAX);
const usernameField = z.string().max(64).transform((value, ctx): Username => {
  const check = checkUsername(value);
  if (!check.ok) {
    ctx.addIssue({ code: "custom", message: check.reason });
    return z.NEVER;
  }
  return check.username;
});

const availabilityInput = z.object({ username: usernameField, firstName: z.string().max(NAME_MAX), lastName: z.string().max(NAME_MAX) });

export type UsernameCheckResult = { kind: "available" } | { kind: "taken"; suggestions: string[] } | { kind: "invalid" };

/** 3f, while typing: is this username free, and if not, which of the name's suggestions are. */
export async function checkUsernameAvailability(input: z.input<typeof availabilityInput>): Promise<UsernameCheckResult> {
  const parsed = availabilityInput.safeParse(input);
  if (!parsed.success) return { kind: "invalid" };
  const creatorId = await requireSignedIn();
  const { username, firstName, lastName } = parsed.data;
  return usernameAvailability({ creatorId, username, name: { firstName, lastName } });
}

export type AvatarUploadResult = { ok: true } | { ok: false };

/**
 * "Save Photo": stores the browser's 256 px WebP crop. The original was checked for type and size before
 * cropping; here only a WebP of at most 200 KB is accepted.
 */
export async function uploadAvatar(formData: FormData): Promise<AvatarUploadResult> {
  const creatorId = await requireSignedIn();
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0 || file.size > AVATAR_LIMITS.croppedMaxBytes) return { ok: false };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!isWebp(bytes)) return { ok: false };
  await saveAvatarDraft({ creatorId, webp: bytes });
  return { ok: true };
}

const profileInput = z.object({ firstName: name, lastName: name, username: usernameField });

export type CompleteProfileResult =
  | { kind: "invalid" }
  | { kind: "photo-missing" }
  | { kind: "username-taken"; suggestions: string[] };

/**
 * "Continue" on 3f: creates the profile, sets Kabir's seeded call back to 2h 15m so the first Bookings visit reads
 * as designed, and opens "Here's your website". Only failures return.
 */
export async function submitProfile(input: z.input<typeof profileInput>): Promise<CompleteProfileResult> {
  const parsed = profileInput.safeParse(input);
  if (!parsed.success) return { kind: "invalid" };
  const creatorId = await requireSignedIn();
  const result = await completeProfile({ creatorId, ...parsed.data });
  if (result.kind === "created") {
    await moveNextCall({ creatorId, state: "c1", now: new Date() });
    redirect("/onboarding/website");
  }
  if (result.kind === "already-complete") redirect("/bookings");
  return result;
}
