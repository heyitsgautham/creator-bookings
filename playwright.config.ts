import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./e2e/support/env.ts";

/**
 * End-to-end specs in e2e/. They run against BASE_URL (default: BETTER_AUTH_URL from .env.local) and start
 * `pnpm dev` there when nothing is listening. Specs share one database, so they run one at a time.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  workers: 1,
  fullyParallel: false,
  reporter: "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure", timezoneId: "Asia/Kolkata" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1024 } }, grepInvert: /@phone/ },
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } }, grep: /@phone/ },
  ],
  webServer: { command: "pnpm dev", url: `${BASE_URL}/api/auth/ok`, reuseExistingServer: true, timeout: 120_000 },
});
