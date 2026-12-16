import { expect, test } from "@playwright/test";
import pg from "pg";
import { databaseUrl } from "./support/env.ts";
import { closeTestDb, completeProfile, signUpCreator } from "./support/test-account.ts";

test.afterAll(closeTestDb);

async function kabirStartsInMinutes(creatorId: string): Promise<number> {
  const client = new pg.Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    const { rows } = await client.query<{ minutes: number }>(
      "select extract(epoch from starts_at - now()) / 60 as minutes from call where creator_id = $1 and seed_key = 'kabir'",
      [creatorId],
    );
    return Number(rows[0]?.minutes);
  } finally {
    await client.end();
  }
}

test("a signed-out visitor is sent to sign in", async ({ page }) => {
  const response = await page.request.get("/home", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/sign-in$/);
});

test("a creator without a profile is sent to profile completion", async ({ page }) => {
  await signUpCreator(page.request);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
});

test("the shell shows the signed-in creator's own name, contact and website", async ({ page }) => {
  const creator = await signUpCreator(page.request);
  const username = `shell${creator.id.slice(0, 6).toLowerCase()}`;
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username });
  await page.goto("/home");

  const sidebar = page.getByRole("complementary");
  await expect(sidebar.getByText(`creators.app/${username}`)).toBeVisible();
  await expect(sidebar.getByRole("button", { name: "Account menu for Meher Joshi" })).toContainText(creator.email);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Good (morning|afternoon|evening), Meher$/);
  await expect(sidebar.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
});

test("the account menu works from the keyboard and moves Kabir's call", async ({ page }) => {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `menu${creator.id.slice(0, 6).toLowerCase()}` });
  await page.goto("/home");

  const trigger = page.getByRole("complementary").getByRole("button", { name: "Account menu for Meher Joshi" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("menu", { name: "Account" });
  await expect(menu.getByRole("menuitem", { name: "Next call in 2h 15m" })).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(menu.getByRole("menuitem", { name: "Next call in 2h 15m" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitem", { name: "Call starts in 8 min" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").getByText("Kabir’s call moved · Call starts in 8 min")).toBeVisible();
  expect(await kabirStartsInMinutes(creator.id)).toBeCloseTo(8, 0);
});

test("sign out ends the session", async ({ page }) => {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `out${creator.id.slice(0, 6).toLowerCase()}` });
  await page.goto("/home");

  await page.getByRole("complementary").getByRole("button", { name: "Account menu for Meher Joshi" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  const response = await page.request.get("/home", { maxRedirects: 0 });
  expect(response.headers().location).toMatch(/\/sign-in$/);
});

test("the README demo links move only the caller's call", async ({ page, browser }) => {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `demo${creator.id.slice(0, 6).toLowerCase()}` });

  const otherContext = await browser.newContext();
  const other = await signUpCreator(otherContext.request);
  const otherBefore = await kabirStartsInMinutes(other.id);

  const response = await page.request.get("/demo/c50", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/bookings$/);
  expect(await kabirStartsInMinutes(creator.id)).toBeCloseTo(-2, 0);
  expect(await kabirStartsInMinutes(other.id)).toBeCloseTo(otherBefore, 0);
  await otherContext.close();
});

test("below 1024 px the sidebar folds into a drawer @phone", async ({ page }) => {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `phone${creator.id.slice(0, 6).toLowerCase()}` });
  await page.goto("/home");

  await expect(page.getByRole("complementary")).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  const drawer = page.getByRole("dialog", { name: "Menu" });
  await expect(drawer.getByRole("link", { name: "Home" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
