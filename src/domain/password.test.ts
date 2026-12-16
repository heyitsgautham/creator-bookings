import { describe, expect, it } from "vitest";
import { checkPassword } from "./password";

describe("checkPassword", () => {
  it.each([
    ["weak123", { ok: false, reason: "too-short" }],
    ["abcdefgh!", { ok: false, reason: "missing-number" }],
    ["12345678!", { ok: false, reason: "missing-letter" }],
    ["abcd1234", { ok: false, reason: "missing-symbol" }],
    ["Str0ng!pass", { ok: true }],
    ["kåpoor12 ", { ok: true }],
  ])("checks %s", (password, result) => {
    expect(checkPassword(password)).toEqual(result);
  });
});
