import { expect, test, type Page } from "@playwright/test";
import { CROP_PHOTO, dbRows, existingSignedOutAccount, failServerActions, oversizedPng, resetAuthLimits } from "./support/auth-fixtures.ts";
import { closeTestDb, completeProfile, signUpCreator, uniqueEmail, type TestCreator } from "./support/test-account.ts";

test.afterAll(closeTestDb);
test.beforeEach(resetAuthLimits);

const PURPLE = "rgb(89, 46, 255)";

/** A username no other test run holds. */
function freshUsername(creator: TestCreator): string {
  return `on${creator.id.slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, "")}`;
}

async function openProfile(page: Page): Promise<TestCreator> {
  const creator = await signUpCreator(page.request, uniqueEmail("onboard"));
  await page.goto("/onboarding/profile");
  await expect(page.getByRole("heading", { name: "Complete your profile" })).toBeVisible();
  return creator;
}

async function fillNames(page: Page, username: string) {
  await page.getByRole("textbox", { name: "First Name" }).fill("Aanya");
  await page.getByRole("textbox", { name: "Last Name" }).fill("Kapoor");
  await page.getByRole("textbox", { name: "Username" }).fill(username);
}

const alertInCard = (page: Page) => page.getByRole("main").getByRole("alert");

test("profile completion starts empty, and filling it enables Continue and the address preview", async ({ page }) => {
  const creator = await openProfile(page);
  const continueButton = page.getByRole("button", { name: "Continue" });
  await expect(continueButton).toBeDisabled();
  await expect(page.getByText("creators.app/username")).toBeVisible();

  const username = freshUsername(creator);
  await fillNames(page, `${username.toUpperCase()}!`);
  await expect(page.getByRole("textbox", { name: "Username" })).toHaveValue(username);
  await expect(page.getByText(`creators.app/${username}`)).toBeVisible();
  await expect(continueButton).toBeEnabled();
});

test("a taken username offers free suggestions, and a chip fills the field", async ({ page }) => {
  const holder = await existingSignedOutAccount(page, uniqueEmail("holder"));
  const taken = freshUsername(holder);
  await completeProfile(holder, { firstName: "Aanya", lastName: "Holder", username: taken });
  await openProfile(page);
  await fillNames(page, taken);

  await expect(alertInCard(page)).toHaveText("This username is already taken.");
  const chip = page.getByRole("button", { name: "Use aanya.kapoor" });
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(page.getByRole("textbox", { name: "Username" })).toHaveValue("aanya.kapoor");
  await expect(page.getByText("creators.app/aanya.kapoor")).toBeVisible();
});

test("Continue without a photo, a file over 5 MB and a file that is not a PNG or JPG each explain themselves", async ({ page }) => {
  const creator = await openProfile(page);
  await fillNames(page, freshUsername(creator));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(alertInCard(page)).toHaveText("A profile photo is required");

  const picker = page.locator('input[type="file"]');
  await picker.setInputFiles(oversizedPng());
  await expect(alertInCard(page)).toHaveText("This file is too large. Please use a PNG or JPG under 5MB.");
  await picker.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from("GIF89a not really a png") });
  await expect(alertInCard(page)).toHaveText("This file isn't a PNG or JPG. Please use a PNG or JPG under 5MB.");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("a failed upload offers Try Again, which sends the same crop once the connection is back", async ({ page }) => {
  const creator = await openProfile(page);
  await fillNames(page, freshUsername(creator));
  await page.locator('input[type="file"]').setInputFiles(CROP_PHOTO);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: "Your photo" })).toBeVisible();

  const restore = await failServerActions(page);
  await dialog.getByRole("button", { name: "Save Photo" }).click();
  await expect(dialog.getByRole("heading", { name: "Upload failed" })).toBeVisible();
  await restore();
  await dialog.getByRole("button", { name: "Try Again" }).click();
  await expect(page.getByRole("button", { name: "Replace Photo" })).toBeVisible();
  const [draft] = await dbRows<{ bytes: number }>("select octet_length(avatar_webp) as bytes from avatar_draft where creator_id = $1", [creator.id]);
  expect(draft?.bytes).toBeGreaterThan(0);
});

test("the cropper zooms, Save Photo turns Continue purple, and Continue saves the profile and opens the website", async ({ page }) => {
  const creator = await openProfile(page);
  const username = freshUsername(creator);
  await fillNames(page, username);
  await page.locator('input[type="file"]').setInputFiles(CROP_PHOTO);
  const dialog = page.getByRole("dialog", { name: "Crop your photo" });
  const zoom = dialog.getByRole("slider", { name: "Zoom" });
  await expect(zoom).toHaveValue("1");
  await zoom.fill("2");
  await expect(zoom).toHaveValue("2");
  await dialog.getByRole("button", { name: "Save Photo" }).click();
  await expect(page.getByRole("button", { name: "Replace Photo" })).toBeVisible();

  const continueButton = page.getByRole("button", { name: "Continue" });
  await page.mouse.move(0, 0);
  await expect(continueButton).toHaveCSS("background-color", PURPLE);
  await continueButton.click();
  await expect(page.getByRole("heading", { name: "Here's your website" })).toBeVisible();
  await expect(page.getByText(`creators.app/${username}`).first()).toBeVisible();

  const [saved] = await dbRows<{ username: string; bytes: number; minutes: number }>(
    `select p.username, octet_length(p.avatar_webp) as bytes, extract(epoch from c.starts_at - now()) / 60 as minutes
       from profile p join call c on c.creator_id = p.creator_id and c.seed_key = 'kabir' where p.creator_id = $1`,
    [creator.id],
  );
  expect(saved?.username).toBe(username);
  expect(saved?.bytes).toBeGreaterThan(0);
  expect(Number(saved?.minutes)).toBeCloseTo(135, -1);
  const drafts = await dbRows("select 1 from avatar_draft where creator_id = $1", [creator.id]);
  expect(drafts).toHaveLength(0);
});

test("the website preview follows the pickers, and Complete Building saves the look before Bookings", async ({ page }) => {
  const creator = await signUpCreator(page.request, uniqueEmail("website"));
  await completeProfile(creator, { firstName: "Aanya", lastName: "Kapoor", username: freshUsername(creator) });
  await page.goto("/onboarding/website");

  const preview = page.getByRole("region", { name: "Website preview" });
  const join = preview.getByText("Join", { exact: true });
  await expect(join).toHaveCSS("background-color", PURPLE);
  await page.locator("label", { hasText: "Orange" }).click();
  await expect(page.getByRole("radio", { name: "Orange" })).toBeChecked();
  await expect(join).toHaveCSS("background-color", "rgb(255, 77, 0)");
  await page.locator("label", { hasText: "Urbanist" }).click();
  await expect(join).toHaveCSS("font-family", /Urbanist/);

  await page.getByRole("button", { name: "Complete Building the Website" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  const [look] = await dbRows<{ website_color: string; website_font: string }>(
    "select website_color, website_font from profile where creator_id = $1",
    [creator.id],
  );
  expect(look).toEqual({ website_color: "orange", website_font: "urbanist" });

  await page.goto("/onboarding/website");
  await expect(page.getByRole("radio", { name: "Orange" })).toBeChecked();
  await page.locator("label", { hasText: "Red" }).click();
  await page.getByRole("link", { name: "Skip to Dashboard" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  const [kept] = await dbRows<{ website_color: string }>("select website_color from profile where creator_id = $1", [creator.id]);
  expect(kept?.website_color).toBe("orange");
});

test("@phone profile completion and the website preview fit a 390 px phone", async ({ page }) => {
  const creator = await openProfile(page);
  let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await completeProfile(creator, { firstName: "Aanya", lastName: "Kapoor", username: freshUsername(creator) });
  await page.goto("/onboarding/website");
  await expect(page.getByRole("heading", { name: "Make it yours" })).toBeVisible();
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
