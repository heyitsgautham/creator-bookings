import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { CreatorId } from "@/domain/ids";
import { usernameSuggestions, type Username } from "@/domain/username";
import type { WebsiteColor, WebsiteFont } from "@/domain/website";
import { avatarPath } from "./creator-summary";
import { db } from "./db/client";
import { avatarDraft, profile } from "./db/schema";

/** How many alternatives 3f shows under a taken username. */
const SUGGESTION_COUNT = 3;

export type UsernameAvailability = { kind: "available" } | { kind: "taken"; suggestions: Username[] };

/**
 * Whether a username is free, and when it is not, the first suggestions built from the creator's name that are.
 * A creator never collides with themselves, so re-checking their own saved username reads available.
 */
export async function usernameAvailability(input: {
  creatorId: CreatorId;
  username: Username;
  name: { firstName: string; lastName: string };
}): Promise<UsernameAvailability> {
  const candidates = [input.username, ...usernameSuggestions(input.name)];
  const holders = await db
    .select({ username: profile.username, creatorId: profile.creatorId })
    .from(profile)
    .where(inArray(profile.username, candidates));
  const taken = new Set(holders.filter((row) => row.creatorId !== input.creatorId).map((row) => row.username));
  if (!taken.has(input.username)) return { kind: "available" };
  const suggestions = candidates.slice(1).filter((candidate) => candidate !== input.username && !taken.has(candidate));
  return { kind: "taken", suggestions: suggestions.slice(0, SUGGESTION_COUNT) };
}

/** Keeps the cropped photo from "Save Photo" until "Continue" creates the profile. Replaces any earlier one. */
export async function saveAvatarDraft(input: { creatorId: CreatorId; webp: Buffer }): Promise<void> {
  await db
    .insert(avatarDraft)
    .values({ creatorId: input.creatorId, avatarWebp: input.webp })
    .onConflictDoUpdate({ target: avatarDraft.creatorId, set: { avatarWebp: input.webp, updatedAt: new Date() } });
}

/** The photo saved before a reload, so profile completion can show it again. */
export async function readAvatarDraft(creatorId: CreatorId): Promise<Buffer | null> {
  const [row] = await db.select({ webp: avatarDraft.avatarWebp }).from(avatarDraft).where(eq(avatarDraft.creatorId, creatorId));
  return row?.webp ?? null;
}

export type CompleteProfileResult =
  | { kind: "created" }
  | { kind: "already-complete" }
  | { kind: "photo-missing" }
  | { kind: "username-taken"; suggestions: Username[] };

/**
 * Creates the profile from the names, the username and the saved photo, and drops the draft photo, in one
 * transaction. A username someone else holds, even one claimed a moment ago, comes back as taken.
 */
export async function completeProfile(input: {
  creatorId: CreatorId;
  firstName: string;
  lastName: string;
  username: Username;
}): Promise<CompleteProfileResult> {
  const { creatorId, firstName, lastName, username } = input;
  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx.select({ creatorId: profile.creatorId }).from(profile).where(eq(profile.creatorId, creatorId));
    if (existing) return { kind: "already-complete" as const };

    const [draft] = await tx.select({ webp: avatarDraft.avatarWebp }).from(avatarDraft).where(eq(avatarDraft.creatorId, creatorId));
    if (!draft) return { kind: "photo-missing" as const };

    const inserted = await tx
      .insert(profile)
      .values({ creatorId, firstName, lastName, username, avatarWebp: draft.webp })
      .onConflictDoNothing({ target: profile.username })
      .returning({ creatorId: profile.creatorId });
    if (inserted.length === 0) return { kind: "username-taken" as const };

    await tx.delete(avatarDraft).where(eq(avatarDraft.creatorId, creatorId));
    return { kind: "created" as const };
  });

  if (outcome.kind !== "username-taken") return outcome;
  const availability = await usernameAvailability({ creatorId, username, name: { firstName, lastName } });
  return { kind: "username-taken", suggestions: availability.kind === "taken" ? availability.suggestions : [] };
}

export type WebsitePreview = {
  fullName: string;
  username: string;
  avatarUrl: string;
  color: WebsiteColor;
  font: WebsiteFont;
};

/** What "Here's your website" shows: the creator's own name, address and photo, in their saved look. */
export async function readWebsitePreview(creatorId: CreatorId): Promise<WebsitePreview> {
  const [row] = await db
    .select({
      firstName: profile.firstName,
      lastName: profile.lastName,
      username: profile.username,
      color: profile.websiteColor,
      font: profile.websiteFont,
      version: profile.updatedAt,
    })
    .from(profile)
    .where(eq(profile.creatorId, creatorId));
  if (!row) throw new Error(`Creator ${creatorId} has no profile; requireCreator should have redirected`);
  return {
    fullName: `${row.firstName} ${row.lastName}`.trim(),
    username: row.username,
    avatarUrl: avatarPath(creatorId, row.version),
    color: row.color,
    font: row.font,
  };
}

/** Saves the colour and font picked on 3g. */
export async function saveWebsiteLook(input: { creatorId: CreatorId; color: WebsiteColor; font: WebsiteFont }): Promise<void> {
  await db.update(profile).set({ websiteColor: input.color, websiteFont: input.font }).where(eq(profile.creatorId, input.creatorId));
}
