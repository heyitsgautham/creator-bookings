/*
 * What the harness may clean up. Fixtures delete only rows that belong to accounts the harness itself makes, so
 * a run never touches a real creator's account, username or rate limits, even on a shared database.
 */

/**
 * Domains no real person signs up with: example.com is reserved by RFC 2606, and resend.dev is Resend's test
 * inbox. Every address the specs and recipes sign up with is at one of these.
 */
const TEST_DOMAINS = ["example.com", "resend.dev"] as const;

/** The Figma's phone, which 3a and 3e sign up with, and the address better-auth stores for its account. */
const HARNESS_PHONE = "+919876543210";
const HARNESS_PHONE_ADDRESS = "919876543210@phone.creators.invalid";

/** Throws before a fixture deletes an account that the harness did not make. */
export function assertTestEmail(email: string): void {
  const domain = email.slice(email.lastIndexOf("@") + 1).toLowerCase();
  if (!TEST_DOMAINS.some((test) => domain === test)) {
    throw new Error(`Refusing to delete ${email}: fixtures only remove accounts at ${TEST_DOMAINS.join(" or ")}.`);
  }
}

/** A SQL condition that holds only when the "user" row under `alias` is one of the harness's own accounts. */
export function isTestUser(alias: string): string {
  const domains = TEST_DOMAINS.map((domain) => `'${domain}'`).join(", ");
  return `(split_part(lower(${alias}.email), '@', 2) in (${domains}) or ${alias}.phone_number = '${HARNESS_PHONE}' or ${alias}.email = '${HARNESS_PHONE_ADDRESS}')`;
}

/**
 * The client part of the rate-limit keys the harness's own requests create. better-auth keys a limit by
 * "<client address>|<path>" and masks IPv6 to its /64, so a local run's requests come from 127.0.0.1, or from
 * ::1, which masks to all zeros. Cleanups clear only these rows, never another client's.
 */
export const HARNESS_CLIENTS: readonly string[] = ["127.0.0.1", "0000:0000:0000:0000:0000:0000:0000:0000"];
