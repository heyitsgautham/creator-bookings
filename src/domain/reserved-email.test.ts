import { describe, expect, it } from "vitest";
import { parseEmail } from "./contact";
import { canReceiveMail } from "./reserved-email";

function email(input: string) {
  const parsed = parseEmail(input);
  if (parsed === null) throw new Error(`expected ${input} to parse`);
  return parsed;
}

describe("canReceiveMail", () => {
  it.each([
    "aanya@example.com",
    "aanya@example.org",
    "aanya@example.net",
    "aanya@mail.example.com",
    "aanya@studio.test",
    "aanya@nowhere.invalid",
    "919876543210@phone.creators.invalid",
    "aanya@site.example",
    "aanya@dev.localhost",
  ])("says %s can never receive mail", (address) => {
    expect(canReceiveMail(email(address))).toBe(false);
  });

  it.each(["aanya@gmail.com", "aanya@notexample.com", "aanya@example.co", "aanya@example.com.in", "delivered@resend.dev", "aanya@test.com"])(
    "says %s may receive mail",
    (address) => {
      expect(canReceiveMail(email(address))).toBe(true);
    },
  );
});
