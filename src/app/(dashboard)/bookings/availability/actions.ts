"use server";

import { refresh } from "next/cache";
import * as z from "zod";
import type { Availability } from "@/domain/availability";
import { availabilityProblem } from "@/domain/availability-invariants";
import { availabilitySchema } from "@/domain/availability-schema";
import { CALL_KINDS } from "@/domain/call";
import type { Rupees } from "@/domain/money";
import { priceTableSchema, type PriceTable } from "@/domain/pricing";
import { saveAvailability } from "@/server/availability/store";
import { savePriceTable } from "@/server/availability/pricing-store";
import { sendTestRequest } from "@/server/availability/test-request";
import { requireCreator } from "@/server/session";

const COULD_NOT_SAVE = "Couldn’t save those changes. Check them and try again.";

const availabilityInput = availabilitySchema.superRefine((value, ctx) => {
  const problem = availabilityProblem(value);
  if (problem) ctx.addIssue({ code: "custom", message: problem });
});

export type SaveAvailabilityResult = { ok: true; availability: Availability } | { ok: false; message: string };

/** "Save availability". The first save creates the creator's row and puts Kabir's call 2h 15m ahead. */
export async function saveAvailabilityAction(input: unknown): Promise<SaveAvailabilityResult> {
  const parsed = availabilityInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: COULD_NOT_SAVE };
  const creatorId = await requireCreator();
  const availability = await saveAvailability({ creatorId, availability: parsed.data, now: new Date() });
  refresh();
  return { ok: true, availability };
}

export type SavePricesResult = { ok: true; prices: PriceTable } | { ok: false; message: string };

/** "Save prices". New requests take their price from the saved table. */
export async function savePricesAction(input: unknown): Promise<SavePricesResult> {
  const parsed = priceTableSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: COULD_NOT_SAVE };
  const creatorId = await requireCreator();
  const prices = await savePriceTable({ creatorId, prices: parsed.data, now: new Date() });
  refresh();
  return { ok: true, prices };
}

const testRequestInput = z.object({
  kind: z.enum(CALL_KINDS),
  minutes: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)]),
});

export type TestRequestActionResult = { ok: true; fanName: string; price: Rupees } | { ok: false; message: string };

/** "Send test request" on the Pricing tab: a demo fan requests a call at the creator's saved price. */
export async function sendTestRequestAction(input: unknown): Promise<TestRequestActionResult> {
  const parsed = testRequestInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Pick a call type and length." };
  const creatorId = await requireCreator();
  const result = await sendTestRequest({ creatorId, ...parsed.data, now: new Date() });
  if (!result.ok) return { ok: false, message: "No open slot in your hours yet. Add hours on Availability first." };
  refresh();
  return { ok: true, fanName: result.fanName, price: result.price };
}
