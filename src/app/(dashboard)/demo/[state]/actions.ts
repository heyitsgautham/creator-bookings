"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import { DEMO_STATE_IDS } from "@/domain/demo-state";
import { moveNextCall } from "@/server/demo-states";
import { BOOKINGS_PATH, requireCreator } from "@/server/session";

const demoStateForm = z.object({ state: z.enum(DEMO_STATE_IDS) });

/**
 * The confirm button on a README demo link. A POST, so a link or image on another site can only open the
 * question, never move the call: the browser sends no session cookie on a cross-site POST, and Next refuses a
 * server action whose Origin is not this site.
 */
export async function confirmDemoState(form: FormData): Promise<void> {
  const parsed = demoStateForm.safeParse({ state: form.get("state") });
  if (!parsed.success) redirect(BOOKINGS_PATH);
  const creatorId = await requireCreator();
  await moveNextCall({ creatorId, state: parsed.data.state, now: new Date() });
  // Drops the browser's cached dashboard pages, so Home shows the moved call's card without a reload.
  refresh();
  redirect(BOOKINGS_PATH);
}
