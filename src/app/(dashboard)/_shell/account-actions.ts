"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import { DEMO_STATE_IDS } from "@/domain/demo-state";
import { moveNextCall } from "@/server/demo-states";
import { requireCreator } from "@/server/session";

const demoStateInput = z.object({ state: z.enum(DEMO_STATE_IDS) });

/** "Demo states" in the account menu: moves the caller's own seeded Kabir call, then refreshes the page. */
export async function moveToDemoState(input: z.input<typeof demoStateInput>): Promise<void> {
  const { state } = demoStateInput.parse(input);
  const creatorId = await requireCreator();
  await moveNextCall({ creatorId, state, now: new Date() });
  refresh();
}
