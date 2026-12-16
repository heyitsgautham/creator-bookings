import { fileURLToPath } from "node:url";
import type { Page } from "@playwright/test";
import pg from "pg";
import { databaseUrl } from "./env.ts";
import { freeUsername, signUpCreator, type TestCreator } from "./test-account.ts";
import { assertTestEmail, HARNESS_CLIENTS } from "./test-owned.ts";

/** The Figma's phone number on 3a via phone and 3e. */
export const FIGMA_PHONE = "+91 98765 43210";
export const FIGMA_PHONE_E164 = "+919876543210";
/** The address better-auth holds for the Figma phone's account, under the reserved .invalid domain. */
export const FIGMA_PHONE_PLACEHOLDER = "919876543210@phone.creators.invalid";

/** Runs one statement on its own connection and returns its rows, for fixtures and assertions. */
export async function dbRows<Row extends pg.QueryResultRow>(sql: string, values: unknown[] = []): Promise<Row[]> {
  const client = new pg.Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    return (await client.query<Row>(sql, values)).rows;
  } finally {
    await client.end();
  }
}

async function query(sql: string, values: unknown[] = []): Promise<void> {
  await dbRows(sql, values);
}

/**
 * Clears the rate limits the harness's own requests built up, and the Figma phone's code history, since a suite
 * signs in, asks for codes and fails passwords far more often than one person would in a minute.
 */
export async function resetAuthLimits(): Promise<void> {
  await query("delete from rate_limit where split_part(key, '|', 1) = any($1::text[])", [HARNESS_CLIENTS]);
  await query("delete from phone_otp where phone = $1", [FIGMA_PHONE_E164]);
}

/** Removes an account and everything it owns, so a recipe can treat the address as new. */
export async function deleteAccount(email: string): Promise<void> {
  assertTestEmail(email);
  await query('delete from "user" where email = $1', [email]);
}

/** Removes the account a phone number signed up with, and any account holding its address, so its next code signs up a new creator. */
export async function deletePhoneAccount(): Promise<void> {
  await query('delete from "user" where phone_number = $1 or email = $2', [FIGMA_PHONE_E164, FIGMA_PHONE_PLACEHOLDER]);
}

/** An account made before email sign-up refused the phone domain, holding the Figma phone's address. */
export async function squatPhonePlaceholder(): Promise<void> {
  await deletePhoneAccount();
  await query(`insert into "user" (id, name, email) values ('squatter-' || md5(random()::text), '', $1)`, [FIGMA_PHONE_PLACEHOLDER]);
}

/** Ends the browser's session but keeps the browser, as signing out does: its other cookies stay. */
export async function endSession(page: Page): Promise<void> {
  await page.context().clearCookies({ name: /^(__Secure-)?better-auth\.session/ });
}

/** An account that exists but is signed out in this page's browser, for the 3b frames. */
export async function existingSignedOutAccount(page: Page, email: string): Promise<TestCreator> {
  const creator = await signUpCreator(page.request, email);
  await page.context().clearCookies();
  return creator;
}

/** Hides the demo-delivery toast, which exists only because no SMS or email provider is connected. */
export async function hideDemoToast(page: Page): Promise<void> {
  await page.addStyleTag({ content: '[role="status"] > * { display: none !important; }' });
}

/** Moves focus off the autofocused field, as the Figma draws fields at rest. */
export async function blurActive(page: Page): Promise<void> {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
}

/** Frees a username another test creator may hold, so profile completion can claim it. */
export async function releaseUsername(username: string): Promise<void> {
  await freeUsername(username, null);
}

/** The photo the Figma crops on 3f, a 459 × 871 PNG. */
export const CROP_PHOTO = fileURLToPath(new URL("../fixtures/crop-photo.png", import.meta.url));

/** A file that starts like a PNG and is over 5 MB, for the too-large frame. */
export function oversizedPng(): { name: string; mimeType: string; buffer: Buffer } {
  const buffer = Buffer.alloc(5 * 1024 * 1024 + 1024);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer);
  return { name: "huge.png", mimeType: "image/png", buffer };
}

/** Fails every server action request until the returned function is called, as a dropped connection would. */
export async function failServerActions(page: Page): Promise<() => Promise<void>> {
  const pattern = "**/onboarding/profile";
  await page.route(pattern, async (route) => {
    if (route.request().method() === "POST" && route.request().headers()["next-action"]) return route.abort("failed");
    return route.fallback();
  });
  return () => page.unroute(pattern);
}
