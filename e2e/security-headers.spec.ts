import { expect, test, type Page } from "@playwright/test";
import { CROP_PHOTO, resetAuthLimits } from "./support/auth-fixtures.ts";
import { setUpBookings } from "./support/bookings-fixtures.ts";
import { closeTestDb, completeProfile, signUpCreator } from "./support/test-account.ts";

test.afterAll(closeTestDb);
test.beforeEach(resetAuthLimits);

/** Collects every CSP or Permissions-Policy complaint Chrome logs while the test runs, across navigations. */
function policyComplaints(page: Page): string[] {
  const complaints: string[] = [];
  page.on("console", (message) => {
    const text = message.text();
    if (/Content Security Policy|Permissions-Policy|Refused to/i.test(text)) complaints.push(`${page.url()}: ${text}`);
  });
  return complaints;
}

async function visit(page: Page, path: string, ready: (page: Page) => Promise<void>) {
  const response = await page.goto(path);
  expect(response?.ok(), `${path} answered ${response?.status()}`).toBe(true);
  await ready(page);
}

const heading = (name: string | RegExp) => async (page: Page) => {
  await expect(page.getByRole("heading", { name }).first()).toBeVisible();
};

test("every response carries the security headers", async ({ page }) => {
  for (const path of ["/", "/sign-in", "/api/auth/ok"]) {
    const response = await page.request.get(path);
    const headers = response.headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).toContain("object-src 'none'");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toContain("camera=()");
  }
});

test("the public pages render with no policy complaints", async ({ page }) => {
  const complaints = policyComplaints(page);
  await visit(page, "/", heading("Lo-Fi Dummy Headline Goes Here"));
  await visit(page, "/sign-in", heading("Welcome to Creators.app"));
  await page.getByRole("button", { name: "Use Mobile Number" }).click();
  await visit(page, "/reset-password?token=not-a-real-token", heading("Set a new password"));
  await visit(page, "/privacy", heading(/Privacy/));
  await visit(page, "/terms", heading(/Terms/));
  expect(complaints).toEqual([]);
});

test("onboarding, with the photo crop and upload, renders with no policy complaints", async ({ page }) => {
  const complaints = policyComplaints(page);
  const creator = await signUpCreator(page.request);
  await visit(page, "/onboarding/profile", heading("Complete your profile"));
  // Names first, as a creator fills the form, so the page has hydrated before the photo is picked.
  await page.getByRole("textbox", { name: "First Name" }).fill("Meher");
  await page.getByRole("textbox", { name: "Last Name" }).fill("Joshi");
  await page.getByRole("textbox", { name: "Username" }).fill(`csp${creator.id.slice(0, 8).toLowerCase()}`);
  await expect(page.getByText(`creators.app/csp${creator.id.slice(0, 8).toLowerCase()}`)).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(CROP_PHOTO);
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible();
  await page.getByRole("button", { name: "Save Photo" }).click();
  await expect(page.getByRole("button", { name: "Replace Photo" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Make it yours" })).toBeVisible();
  expect(complaints).toEqual([]);
});

test("the dashboard and the avatar route render with no policy complaints", async ({ page }) => {
  const complaints = policyComplaints(page);
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `csd${creator.id.slice(0, 8).toLowerCase()}` });
  await setUpBookings(creator.id);
  const main = (page: Page) => expect(page.getByRole("main").first()).toBeVisible();
  for (const path of ["/home", "/bookings", "/bookings/availability", "/bookings/availability?tab=pricing", "/bookings/past", "/messages"]) {
    await visit(page, path, main);
  }
  await visit(page, `/api/avatar/${creator.id}`, async () => undefined);
  await visit(page, "/home", main);
  const avatar = page.getByRole("complementary").locator('img[src*="/api/avatar/"]').filter({ visible: true }).first();
  await expect(avatar).toHaveJSProperty("complete", true);
  expect(await avatar.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect(complaints).toEqual([]);
});

test("Google sign-in leaves for Google with no policy complaints", async ({ page }) => {
  test.skip(!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), "this server has no Google client");
  const complaints = policyComplaints(page);
  await visit(page, "/sign-in", heading("Welcome to Creators.app"));
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.waitForURL(/accounts\.google\.com/);
  expect(complaints.filter((complaint) => !complaint.includes("accounts.google.com"))).toEqual([]);
});
