import { describe, expect, it } from "vitest";
import { initials } from "./person";

describe("initials", () => {
  it.each([
    ["Aanya Kapoor", "AK"],
    ["Karina Dang", "KD"],
    ["priya", "P"],
    ["  Meera   Iyer  Rao ", "MR"],
    ["", ""],
  ])("reads %s as %s", (name, letters) => {
    expect(initials(name)).toBe(letters);
  });
});
