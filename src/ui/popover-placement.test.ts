import { describe, expect, it } from "vitest";
import { placePanel } from "./popover-placement";

const viewport = { width: 390, height: 844 };
const margin = 16;

/** A trigger box at the given top, 20 px tall, its right edge 24 px from the window's right. */
const trigger = (top: number, left = 320) => ({ top, bottom: top + 20, left, right: left + 46 });

describe("placePanel", () => {
  it("keeps the asked-for side when the panel fits there", () => {
    expect(
      placePanel({ anchor: trigger(100), panel: { width: 280, height: 360 }, viewport, placement: "bottom-end", offset: 40, flippedOffset: 6, margin }),
    ).toEqual({ side: "bottom", top: 160, bottom: null, left: null, right: 24, maxHeight: null });
  });

  it("flips above the trigger when the panel runs off the bottom and fits above, at the flipped gap", () => {
    // The C26 copy popover on a phone: Monday's Copy at y=472, panel 363 px tall, 40 px under it.
    expect(
      placePanel({ anchor: trigger(472), panel: { width: 280, height: 363 }, viewport, placement: "bottom-end", offset: 40, flippedOffset: 6, margin }),
    ).toEqual({ side: "top", top: null, bottom: 844 - 472 + 6, left: null, right: 24, maxHeight: null });
  });

  it("counts the flipped gap, not the asked one, when deciding whether the other side fits", () => {
    // 358 px of room below, and above 388 px at the 6 px flipped gap but only 354 at the asked 40 px.
    expect(
      placePanel({ anchor: trigger(410), panel: { width: 280, height: 363 }, viewport, placement: "bottom-end", offset: 40, flippedOffset: 6, margin }),
    ).toMatchObject({ side: "top", bottom: 844 - 410 + 6, maxHeight: null });
  });

  it("flips below a top placement that has no room above", () => {
    expect(
      placePanel({ anchor: trigger(60), panel: { width: 224, height: 200 }, viewport, placement: "top-start", offset: 8, flippedOffset: 6, margin }),
    ).toEqual({ side: "bottom", top: 86, bottom: null, left: 320 - (320 + 224 - (390 - 16)), right: null, maxHeight: null });
  });

  it("caps the height on the roomier side when the panel fits on neither, so it scrolls inside", () => {
    const short = { width: 844, height: 390 };
    expect(
      placePanel({ anchor: trigger(150, 500), panel: { width: 280, height: 363 }, viewport: short, placement: "bottom-end", offset: 6, flippedOffset: 6, margin }),
    ).toEqual({ side: "bottom", top: 176, bottom: null, left: null, right: 844 - 546, maxHeight: 390 - 170 - 6 - 16 });
    expect(
      placePanel({ anchor: trigger(250, 500), panel: { width: 280, height: 363 }, viewport: short, placement: "bottom-end", offset: 6, flippedOffset: 6, margin }),
    ).toEqual({ side: "top", top: null, bottom: 390 - 250 + 6, left: null, right: 844 - 546, maxHeight: 250 - 6 - 16 });
  });

  it("keeps a start-aligned panel inside the window's right margin", () => {
    expect(
      placePanel({ anchor: trigger(100, 300), panel: { width: 200, height: 100 }, viewport, placement: "bottom-start", offset: 6, flippedOffset: 6, margin }).left,
    ).toBe(390 - 16 - 200);
  });

  it("keeps an end-aligned panel inside the window's left margin", () => {
    expect(
      placePanel({ anchor: trigger(100, 4), panel: { width: 280, height: 100 }, viewport, placement: "bottom-end", offset: 6, flippedOffset: 6, margin }).right,
    ).toBe(390 - 16 - 280);
  });

  it("never lets either edge start inside the margin, even for a panel wider than the window", () => {
    const wide = placePanel({ anchor: trigger(100, 4), panel: { width: 500, height: 100 }, viewport, placement: "bottom-start", offset: 6, flippedOffset: 6, margin });
    expect(wide.left).toBe(16);
    const end = placePanel({ anchor: trigger(100, 380), panel: { width: 100, height: 100 }, viewport, placement: "bottom-end", offset: 6, flippedOffset: 6, margin });
    expect(end.right).toBe(16);
  });

  it("places an unmeasured panel on the asked-for side, as before it has a size", () => {
    expect(
      placePanel({ anchor: trigger(800), panel: { width: 0, height: 0 }, viewport, placement: "bottom-start", offset: 6, flippedOffset: 6, margin }),
    ).toEqual({ side: "bottom", top: 826, bottom: null, left: 320, right: null, maxHeight: null });
  });
});
