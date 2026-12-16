import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { toCreatorId, type CreatorId } from "@/domain/ids";
import { auth } from "./auth/auth";
import { db } from "./db/client";
import { profile } from "./db/schema";

export const SIGN_IN_PATH = "/sign-in";
export const ONBOARDING_PATH = "/onboarding/profile";
export const BOOKINGS_PATH = "/bookings";

const readSession = cache(async () => auth.api.getSession({ headers: await headers() }));

const hasProfile = cache(async (creatorId: CreatorId) => {
  const [row] = await db.select({ creatorId: profile.creatorId }).from(profile).where(eq(profile.creatorId, creatorId)).limit(1);
  return row !== undefined;
});

/**
 * The signed-in user, who may still be completing their profile. For the onboarding pages and their actions.
 * Signed-out visitors go to sign in. Reads the request, so call it inside a Suspense boundary.
 */
export async function requireSignedIn(): Promise<CreatorId> {
  const session = await readSession();
  if (!session) redirect(SIGN_IN_PATH);
  return toCreatorId(session.user.id);
}

/** Where a signed-in visitor belongs, Bookings or profile completion, and null for a signed-out one. For /sign-in. */
export async function signedInHome(): Promise<typeof BOOKINGS_PATH | typeof ONBOARDING_PATH | null> {
  const session = await readSession();
  if (!session) return null;
  return (await hasProfile(toCreatorId(session.user.id))) ? BOOKINGS_PATH : ONBOARDING_PATH;
}

/**
 * The signed-in user who has not finished their profile, for profile completion. Signed-out visitors go to
 * sign in, and creators whose profile is done go to Bookings.
 */
export async function requireUnfinishedProfile(): Promise<CreatorId> {
  const creatorId = await requireSignedIn();
  if (await hasProfile(creatorId)) redirect(BOOKINGS_PATH);
  return creatorId;
}

/**
 * The signed-in creator with a finished profile. Every dashboard page, action and route starts here, and every
 * query takes the id it returns, never one from the client. Signed-out visitors go to sign in and unfinished
 * profiles to profile completion.
 */
export async function requireCreator(): Promise<CreatorId> {
  const creatorId = await requireSignedIn();
  if (!(await hasProfile(creatorId))) redirect(ONBOARDING_PATH);
  return creatorId;
}
