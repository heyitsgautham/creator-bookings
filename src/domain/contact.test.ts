import { describe, expect, it } from "vitest";
import { formatIndianPhone, parseEmail, parseIndianPhone } from "./contact";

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
