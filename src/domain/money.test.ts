import { describe, expect, it } from "vitest";
import { formatRupees, toRupees } from "./money";

describe("formatRupees", () => {
  it.each([
    [1500, "₹1,500"],
    [800, "₹800"],
    [0, "₹0"],
    [100000, "₹1,00,000"],
  ])("formats %i as %s", (amount, label) => {
    expect(formatRupees(toRupees(amount))).toBe(label);
  });
});

describe("toRupees", () => {
  it.each([-1, 1.5, Number.NaN])("rejects %s", (amount) => {
    expect(() => toRupees(amount)).toThrow(RangeError);
  });
});
