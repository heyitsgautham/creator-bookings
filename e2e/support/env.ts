import { existsSync } from "node:fs";

// The harness runs outside Next, so it reads .env.local itself. Variables already set in the shell win.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

/** The app under test. Defaults to the auth URL, so sign-up cookies are issued for the host being screenshotted. */
export const BASE_URL = process.env.BASE_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set; the harness needs it for test fixtures.");
  return url;
}
