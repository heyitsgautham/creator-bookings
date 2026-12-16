import { describe, expect, it } from "vitest";
import { caretAfterDigits, formatIndianPhone, formatPhoneDraft, parseEmail, parseIndianPhone } from "./contact";

describe("parseEmail", () => {
  it("trims and lowercases a valid address", () => {
    expect(parseEmail("  Aanya@Example.com ")).toBe("aanya@example.com");
  });

  it.each(["aanya.kapoor", "aanya@", "@example.com", "aanya@example", "a b@example.com"])("rejects %s", (input) => {
    expect(parseEmail(input)).toBeNull();
  });
});

describe("parseIndianPhone", () => {
  it.each(["98765 43210", "+91 98765 43210", "09876543210", "919876543210", "+91-98765-43210"])(
    "reads %s as an Indian mobile number",
    (input) => {
      expect(parseIndianPhone(input)).toBe("+919876543210");
    },
  );

  it.each(["12345 67890", "98765", "+1 98765 43210", "98765432101"])("rejects %s", (input) => {
    expect(parseIndianPhone(input)).toBeNull();
  });
});

describe("formatIndianPhone", () => {
  it("groups the number the way the Figma writes it", () => {
    const phone = parseIndianPhone("9876543210");
    if (phone === null) throw new Error("expected a phone number");
    expect(formatIndianPhone(phone)).toBe("+91 98765 43210");
  });
});

describe("formatPhoneDraft", () => {
  it.each([
    ["", ""],
    ["9", "+91 9"],
    ["98765", "+91 98765"],
    ["987654", "+91 98765 4"],
    ["9876543210", "+91 98765 43210"],
    ["+91 98765 4321", "+91 98765 4321"],
    ["+91 98765 43210", "+91 98765 43210"],
  ])("groups %j as the creator types it into %j", (typed, shown) => {
    expect(formatPhoneDraft(typed)).toBe(shown);
  });

  it.each([
    ["+", "+"],
    ["+9", "+9"],
    ["+91", "+91"],
    ["+919", "+91 9"],
    ["+91 ", "+91"],
  ])("lets a typed country code through: %j shows as %j", (typed, shown) => {
    expect(formatPhoneDraft(typed)).toBe(shown);
  });

  it.each([
    ["98765-43210", "+91 98765 43210"],
    ["(98765) 43210", "+91 98765 43210"],
    ["98a76b5", "+91 98765"],
    ["098765 43210", "+91 98765 43210"],
    ["91 98765 43210", "+91 98765 43210"],
  ])("drops everything but digits and the trunk or country prefix: %j shows as %j", (typed, shown) => {
    expect(formatPhoneDraft(typed)).toBe(shown);
  });

  it("keeps a digit too many in view, so the check refuses it rather than a different number going through", () => {
    expect(formatPhoneDraft("+91 98765 432109")).toBe("+91 98765 432109");
    expect(formatPhoneDraft("98765432101")).toBe("+91 98765 432101");
    expect(parseIndianPhone(formatPhoneDraft("98765432101"))).toBeNull();
  });

  it("leaves another country's number for the check to refuse", () => {
    expect(formatPhoneDraft("+1 555 010 9999")).toBe("+15550109999");
    expect(parseIndianPhone(formatPhoneDraft("+1 555 010 9999"))).toBeNull();
  });

  it("always formats into something parseIndianPhone reads once ten digits are in", () => {
    expect(parseIndianPhone(formatPhoneDraft("9876543210"))).toBe("+919876543210");
  });
});

describe("caretAfterDigits", () => {
  it.each([
    [0, 0],
    [2, 3],
    [3, 5],
    [7, 9],
    [8, 11],
    [12, 15],
    [20, 15],
  ])("puts the caret after %i digits of +91 98765 43210 at %i", (digits, position) => {
    expect(caretAfterDigits("+91 98765 43210", digits)).toBe(position);
  });
});
