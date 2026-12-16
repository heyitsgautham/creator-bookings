import { existsSync } from "node:fs";
import { checkTestDatabase } from "./database-guard.ts";

// The harness runs outside Next, so it reads .env.local itself. Variables already set in the shell win.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

/** The app under test. Defaults to the auth URL, so sign-up cookies are issued for the host being screenshotted. */
export const BASE_URL = process.env.BASE_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

/** Throws unless DATABASE_URL, when set, is a local database or E2E_ALLOW_REMOTE_DB=1 allows another. */
export function refuseSharedDatabase(): void {
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const check = checkTestDatabase(url, process.env.E2E_ALLOW_REMOTE_DB);
  if (!check.ok) throw new Error(check.reason);
}

/** The database fixtures write to, after refuseSharedDatabase has checked it. */
export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set; the harness needs it for test fixtures.");
  refuseSharedDatabase();
  return url;
}
