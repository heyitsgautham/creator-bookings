import { describe, expect, it } from "vitest";
import { greetingFor } from "./greeting";

describe("greetingFor", () => {
  it.each([
    ["2026-12-16T03:00:00Z", "Good morning"],
    ["2026-12-16T08:30:00Z", "Good afternoon"],
    ["2026-12-16T14:00:00Z", "Good evening"],
    ["2026-12-16T21:00:00Z", "Good evening"],
  ])("greets at %s in India with %s", (instant, greeting) => {
    expect(greetingFor(new Date(instant), "Asia/Kolkata")).toBe(greeting);
  });
});
