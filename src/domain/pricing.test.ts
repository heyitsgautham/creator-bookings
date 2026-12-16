import { describe, expect, it } from "vitest";
import { toRupees } from "./money";
import {
  formatPriceInput,
  parsePrice,
  priceDraftDirty,
  priceDraftFrom,
  priceProblemMessage,
  priceTableSchema,
  readPriceDraft,
} from "./pricing";

describe("parsePrice", () => {
  it("reads whole rupees, with or without the symbol and grouping", () => {
    expect(parsePrice("1500")).toEqual({ ok: true, price: toRupees(1500) });
    expect(parsePrice(" ₹1,500 ")).toEqual({ ok: true, price: toRupees(1500) });
    expect(parsePrice("1,00,000")).toEqual({ ok: true, price: toRupees(100000) });
  });

  it("refuses empty, fractional and out-of-range amounts", () => {
    expect(parsePrice("")).toEqual({ ok: false, problem: "empty" });
    expect(parsePrice("12.50")).toEqual({ ok: false, problem: "not-whole" });
    expect(parsePrice("abc")).toEqual({ ok: false, problem: "not-whole" });
    expect(parsePrice("99")).toEqual({ ok: false, problem: "too-low" });
    expect(parsePrice("100001")).toEqual({ ok: false, problem: "too-high" });
  });

  it("explains each problem", () => {
    expect(priceProblemMessage("too-low")).toBe("Set at least ₹100.");
    expect(priceProblemMessage("too-high")).toBe("Keep it under ₹1,00,000.");
  });
});

describe("formatPriceInput", () => {
  it("groups digits the Indian way, without the symbol the field already shows", () => {
    expect(formatPriceInput(toRupees(1500))).toBe("1,500");
    expect(formatPriceInput(toRupees(100000))).toBe("1,00,000");
  });
});

describe("priceTableSchema", () => {
  const table = {
    video: { 15: 900, 30: 1500, 45: 2000, 60: 2500 },
    voice: { 15: 800, 30: 1200, 45: 1600, 60: 2000 },
  };

  it("accepts a full table", () => {
    expect(priceTableSchema.parse(table).video[30]).toBe(1500);
  });

  it("refuses a missing length or an amount out of range", () => {
    expect(priceTableSchema.safeParse({ ...table, voice: { 15: 800, 30: 1200, 45: 1600 } }).success).toBe(false);
    expect(priceTableSchema.safeParse({ ...table, video: { ...table.video, 15: 50 } }).success).toBe(false);
  });
});

describe("price drafts", () => {
  const saved = priceTableSchema.parse({
    video: { 15: 900, 30: 1500, 45: 2000, 60: 2500 },
    voice: { 15: 800, 30: 1200, 45: 1600, 60: 2000 },
  });

  it("starts clean from the saved table", () => {
    const draft = priceDraftFrom(saved);
    expect(draft.video[30]).toBe("1,500");
    expect(priceDraftDirty(draft, saved)).toBe(false);
  });

  it("is clean when the text changes but the amount doesn't", () => {
    const draft = priceDraftFrom(saved);
    expect(priceDraftDirty({ ...draft, video: { ...draft.video, 30: "1500" } }, saved)).toBe(false);
  });

  it("is dirty for a new amount or text that isn't a price", () => {
    const draft = priceDraftFrom(saved);
    expect(priceDraftDirty({ ...draft, voice: { ...draft.voice, 60: "2200" } }, saved)).toBe(true);
    expect(priceDraftDirty({ ...draft, voice: { ...draft.voice, 60: "" } }, saved)).toBe(true);
  });

  it("reads a full draft, or names the first bad cell", () => {
    const draft = priceDraftFrom(saved);
    const changed = { ...draft, video: { ...draft.video, 30: "1,800" } };
    const read = readPriceDraft(changed);
    expect(read.ok && read.table.video[30]).toBe(1800);
    expect(readPriceDraft({ ...draft, voice: { ...draft.voice, 45: "50" } })).toEqual({
      ok: false,
      first: { kind: "voice", minutes: 45 },
    });
  });
});
