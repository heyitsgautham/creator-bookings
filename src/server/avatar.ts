import "server-only";
import { eq } from "drizzle-orm";
import type { CreatorId } from "@/domain/ids";
import { db } from "./db/client";
import { profile } from "./db/schema";

/** A creator's public profile photo as WebP bytes, or null before they upload one. */
export async function readAvatar(creatorId: CreatorId): Promise<Buffer | null> {
  const [row] = await db.select({ avatar: profile.avatarWebp }).from(profile).where(eq(profile.creatorId, creatorId)).limit(1);
  return row?.avatar ?? null;
}
