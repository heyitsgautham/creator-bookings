import { describe, expect, it } from "vitest";
import { checkUsername, normaliseUsername, usernameSuggestions } from "./username";

describe("normaliseUsername", () => {
  it.each([
    ["  Aanya.Kapoor ", "aanya.kapoor"],
    ["@aanya", "aanya"],
    ["Aanya Kapoor", "aanyakapoor"],
    ["aanya!!_k", "aanya_k"],
  ])("normalises %s to %s", (input, output) => {
    expect(normaliseUsername(input)).toBe(output);
  });
});

describe("checkUsername", () => {
  it.each([
    ["aanya", { ok: true, username: "aanya" }],
    ["ab", { ok: false, reason: "too-short" }],
    ["a".repeat(31), { ok: false, reason: "too-long" }],
    [".aanya", { ok: false, reason: "invalid" }],
    ["aanya.", { ok: false, reason: "invalid" }],
    ["aa..nya", { ok: false, reason: "invalid" }],
  ])("checks %s", (input, result) => {
    expect(checkUsername(input)).toEqual(result);
  });
});

describe("usernameSuggestions", () => {
  it("offers the Figma's three suggestions first", () => {
    expect(usernameSuggestions({ firstName: "Aanya", lastName: "Kapoor" }).slice(0, 3)).toEqual([
      "aanya.kapoor",
      "aanya_k",
      "itsaanya",
    ]);
  });

  it("only offers valid, distinct usernames", () => {
    const suggestions = usernameSuggestions({ firstName: "Jo", lastName: "Li" });
    expect(new Set(suggestions).size).toBe(suggestions.length);
    expect(suggestions.every((s) => checkUsername(s).ok)).toBe(true);
  });
});
