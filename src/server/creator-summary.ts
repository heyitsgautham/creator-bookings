import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { DEFAULT_TIME_ZONE } from "@/domain/availability";
import { parseIndianPhone, type IndianPhone } from "@/domain/contact";
import type { CreatorId } from "@/domain/ids";
import { bookingPageUrl, websiteUrl } from "@/domain/website";
import { contactLabel } from "./auth/phone-identity";
import { db } from "./db/client";
import { availability, profile, user } from "./db/schema";

export type CreatorSummary = {
  firstName: string;
  fullName: string;
  /** Email, or the phone number for a creator who signed up by phone. */
  contact: string;
  websiteUrl: string;
  /** creator.link/<username>, where fans book calls. */
  bookingPageUrl: string;
  avatarUrl: string;
  timeZone: string;
};

/** What the shell and greetings show about the signed-in creator. */
export const getCreatorSummary = cache(async (creatorId: CreatorId): Promise<CreatorSummary> => {
  const [row] = await db
    .select({
      email: user.email,
      phoneNumber: user.phoneNumber,
      firstName: profile.firstName,
      lastName: profile.lastName,
      username: profile.username,
      avatarVersion: profile.updatedAt,
      timeZone: availability.timeZone,
    })
    .from(profile)
    .innerJoin(user, eq(user.id, profile.creatorId))
    .leftJoin(availability, eq(availability.creatorId, profile.creatorId))
    .where(eq(profile.creatorId, creatorId))
    .limit(1);
  if (!row) throw new Error(`Creator ${creatorId} has no profile; requireCreator should have redirected`);

  const phone: IndianPhone | null = row.phoneNumber === null ? null : parseIndianPhone(row.phoneNumber);
  return {
    firstName: row.firstName,
    fullName: `${row.firstName} ${row.lastName}`.trim(),
    contact: contactLabel({ email: row.email, phone }),
    websiteUrl: websiteUrl(row.username),
    bookingPageUrl: bookingPageUrl(row.username),
    avatarUrl: avatarPath(creatorId, row.avatarVersion),
    timeZone: row.timeZone ?? DEFAULT_TIME_ZONE,
  };
});

/** The public avatar URL, versioned so a new photo is never served from cache. */
export function avatarPath(creatorId: CreatorId, version: Date): string {
  return `/api/avatar/${creatorId}?v=${version.getTime()}`;
}
