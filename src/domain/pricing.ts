import * as z from "zod";
import { CALL_KINDS, CALL_LENGTHS, type CallKind, type CallLength } from "./call";
import { toRupees, type Rupees } from "./money";

/** What a fan pays for each kind and length of call. New requests take their price from here. */
export type PriceTable = Record<CallKind, Record<CallLength, Rupees>>;

export const MIN_PRICE = 100;
export const MAX_PRICE = 100_000;

export type PriceProblem = "empty" | "not-whole" | "too-low" | "too-high";

/** Reads what a creator typed into a price field: "1500", "₹1,500" and "1,00,000" all work. */
export function parsePrice(text: string): { ok: true; price: Rupees } | { ok: false; problem: PriceProblem } {
  const cleaned = text.replace(/[₹,\s]/g, "");
  if (cleaned === "") return { ok: false, problem: "empty" };
  if (!/^\d+$/.test(cleaned)) return { ok: false, problem: "not-whole" };
  const amount = Number(cleaned);
  if (amount < MIN_PRICE) return { ok: false, problem: "too-low" };
  if (amount > MAX_PRICE) return { ok: false, problem: "too-high" };
  return { ok: true, price: toRupees(amount) };
}

const grouping = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** "1,500": the field already shows the ₹. */
export function formatPriceInput(price: Rupees): string {
  return grouping.format(price);
}

export function priceProblemMessage(problem: PriceProblem): string {
  switch (problem) {
    case "empty":
      return "Enter a price.";
    case "not-whole":
      return "Use whole rupees, like 1,500.";
    case "too-low":
      return `Set at least ₹${grouping.format(MIN_PRICE)}.`;
    case "too-high":
      return `Keep it under ₹${grouping.format(MAX_PRICE)}.`;
    default: {
      const exhaustive: never = problem;
      return exhaustive;
    }
  }
}

const price = z.number().int().min(MIN_PRICE).max(MAX_PRICE).transform(toRupees);
const lengths = z.object({ 15: price, 30: price, 45: price, 60: price });

/** The wire shape of a price table, for the save action. */
export const priceTableSchema = z.object({ video: lengths, voice: lengths }) satisfies z.ZodType<PriceTable, unknown>;

export type PriceTableJson = z.input<typeof priceTableSchema>;

/** What the creator has typed into each price field. */
export type PriceDraft = Record<CallKind, Record<CallLength, string>>;

function mapLengths<From, To>(row: Record<CallLength, From>, map: (value: From) => To): Record<CallLength, To> {
  return { 15: map(row[15]), 30: map(row[30]), 45: map(row[45]), 60: map(row[60]) };
}

export function priceDraftFrom(table: PriceTable): PriceDraft {
  return { video: mapLengths(table.video, formatPriceInput), voice: mapLengths(table.voice, formatPriceInput) };
}

/** True when any field no longer reads as its saved price, including a field that isn't a price at all. */
export function priceDraftDirty(draft: PriceDraft, saved: PriceTable): boolean {
  return CALL_KINDS.some((kind) =>
    CALL_LENGTHS.some((minutes) => {
      const read = parsePrice(draft[kind][minutes]);
      return !read.ok || read.price !== saved[kind][minutes];
    }),
  );
}

function readRow(row: Record<CallLength, string>): { ok: true; prices: Record<CallLength, Rupees> } | { ok: false; minutes: CallLength } {
  const read = mapLengths(row, parsePrice);
  if (!read[15].ok) return { ok: false, minutes: 15 };
  if (!read[30].ok) return { ok: false, minutes: 30 };
  if (!read[45].ok) return { ok: false, minutes: 45 };
  if (!read[60].ok) return { ok: false, minutes: 60 };
  return { ok: true, prices: { 15: read[15].price, 30: read[30].price, 45: read[45].price, 60: read[60].price } };
}

/** The draft as a table, or the first field, row by row, that doesn't hold a valid price. */
export function readPriceDraft(
  draft: PriceDraft,
): { ok: true; table: PriceTable } | { ok: false; first: { kind: CallKind; minutes: CallLength } } {
  const video = readRow(draft.video);
  const voice = readRow(draft.voice);
  if (!video.ok && (voice.ok || video.minutes <= voice.minutes)) return { ok: false, first: { kind: "video", minutes: video.minutes } };
  if (!voice.ok) return { ok: false, first: { kind: "voice", minutes: voice.minutes } };
  if (!video.ok) return { ok: false, first: { kind: "video", minutes: video.minutes } };
  return { ok: true, table: { video: video.prices, voice: voice.prices } };
}
