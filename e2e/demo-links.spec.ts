import { expect, test, type Page } from "@playwright/test";
import { seededCall, setUpBookings } from "./support/bookings-fixtures.ts";
import { closeTestDb, completeProfile, signUpCreator, type TestCreator } from "./support/test-account.ts";

/* The README's /demo/c1, /demo/c48 and /demo/c50 links: opening one only asks, and only its button moves the call. */

test.afterAll(closeTestDb);

/** A creator straight from sign-up, with Kabir's seeded call 2h 15m ahead and no demo state applied yet. */
async function bookingsCreator(page: Page): Promise<TestCreator> {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `dl${creator.id.slice(0, 8).toLowerCase()}` });
  await setUpBookings(creator.id);
  return creator;
}

const upcomingRow = (page: Page, name: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, level: 3 }) });

test("a README demo link only asks, and its button moves Kabir's call and opens Bookings", async ({ page }) => {
  const creator = await bookingsCreator(page);
  const before = (await seededCall(creator.id, "kabir")).startsAt;

  await page.goto("/demo/c48");
  await expect(page.getByRole("heading", { name: "Move Kabir’s call to start in 8 minutes?" })).toBeVisible();
  expect((await seededCall(creator.id, "kabir")).startsAt).toEqual(before);

  await page.getByRole("link", { name: "Not now" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  expect((await seededCall(creator.id, "kabir")).startsAt).toEqual(before);

  await page.goto("/demo/c48");
  await page.getByRole("button", { name: "Move the call" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  await expect(upcomingRow(page, "Kabir Singh").getByText("Starts in 8 min")).toBeVisible();
});

test("a demo link fired from another site changes nothing", async ({ page }) => {
  const creator = await bookingsCreator(page);
  const before = (await seededCall(creator.id, "kabir")).startsAt;

  const opened = await page.request.get("/demo/c50", {
    maxRedirects: 0,
    headers: { "Sec-Fetch-Site": "cross-site", Referer: "https://elsewhere.example/" },
  });
  expect(opened.status()).toBe(200);
  expect((await seededCall(creator.id, "kabir")).startsAt).toEqual(before);

  const actionField = /name="(\$ACTION_ID_[0-9a-f]+)"/.exec(await opened.text())?.[1] ?? "";
  const forged = await page.request.post("/demo/c50", {
    multipart: { [actionField]: "", state: "c50" },
    headers: { Origin: "https://elsewhere.example" },
    maxRedirects: 0,
  });
  expect(forged.status()).not.toBe(303);
  expect((await seededCall(creator.id, "kabir")).startsAt).toEqual(before);
});

test("an unknown demo state shows not found and moves nothing", async ({ page }) => {
  const creator = await bookingsCreator(page);
  const before = (await seededCall(creator.id, "kabir")).startsAt;
  await page.goto("/demo/c99");
  await expect(page.getByText("This page could not be found.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Move the call" })).toBeHidden();
  expect((await seededCall(creator.id, "kabir")).startsAt).toEqual(before);
});

test("the demo question fits a phone @phone", async ({ page }) => {
  await bookingsCreator(page);
  await page.goto("/demo/c50");
  await expect(page.getByRole("button", { name: "Move the call" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("after a demo link moves the call, Home shows the call card without a reload", async ({ page }) => {
  await bookingsCreator(page);
  for (const [state, title] of [
    ["c48", /Your call with Kabir is coming up/],
    ["c50", /Kabir is waiting — your call has started/],
  ] as const) {
    await page.goto(`/demo/${state}`);
    await page.getByRole("button", { name: "Move the call" }).click();
    await expect(page).toHaveURL(/\/bookings$/);
    await page.getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
});

for (const size of [
  { width: 1440, height: 1024 },
  { width: 390, height: 844 },
]) {
  test(`on Availability at ${size.width} px the call card leaves the Save button clickable`, async ({ page }) => {
    await page.setViewportSize(size);
    await bookingsCreator(page);
    await page.goto("/demo/c48");
    await page.getByRole("button", { name: "Move the call" }).click();
    await page.goto("/bookings/availability");
    const card = page.getByRole("region", { name: /Your call with Kabir is coming up/ });
    await expect(card).toBeVisible();
    const save = page.getByRole("button", { name: /Save availability/ });
    const [c, b] = [await card.boundingBox(), await save.boundingBox()];
    if (!c || !b) throw new Error("card or Save button has no box");
    const overlaps = c.x < b.x + b.width && b.x < c.x + c.width && c.y < b.y + b.height && b.y < c.y + c.height;
    expect(overlaps, `card ${JSON.stringify(c)} save ${JSON.stringify(b)}`).toBe(false);
  });
}
