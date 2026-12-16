"use server";

import { redirect } from "next/navigation";
import * as z from "zod";
import { WEBSITE_COLORS, WEBSITE_FONTS } from "@/domain/website";
import { saveWebsiteLook } from "@/server/profile";
import { requireCreator } from "@/server/session";

const lookInput = z.object({ color: z.enum(WEBSITE_COLORS), font: z.enum(WEBSITE_FONTS) });

/** "Complete Building the Website": saves the colour and font, then opens Bookings. */
export async function completeWebsite(input: z.input<typeof lookInput>): Promise<void> {
  const look = lookInput.parse(input);
  const creatorId = await requireCreator();
  await saveWebsiteLook({ creatorId, ...look });
  redirect("/bookings");
}
