import { expect, test, type Page } from "@playwright/test";
import pg from "pg";
import { editWednesdayAndThursday, openAvailability, pickCalendarDay } from "./support/availability-page.ts";
import { databaseUrl } from "./support/env.ts";
import { closeTestDb, jumpToDemoState } from "./support/test-account.ts";

test.afterAll(closeTestDb);

async function query<Row extends Record<string, unknown>>(sql: string, values: unknown[]): Promise<Row[]> {
  const client = new pg.Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    return (await client.query<Row>(sql, values)).rows;
  } finally {
    await client.end();
  }
}

const savedWeekly = async (creatorId: string) =>
  (await query<{ weekly: Record<string, unknown> }>("select weekly from availability where creator_id = $1", [creatorId]))[0]?.weekly;

const block = (page: Page, label: string, day: string) => page.getByRole("button", { name: `Change ${label} on ${day}` });
const rangeAlert = (page: Page) => page.getByRole("region", { name: "Weekly hours" }).getByRole("alert");
const saveButton = (page: Page) => page.getByRole("button", { name: "Save availability" });
const unsavedDialog = (page: Page) => page.getByRole("dialog", { name: "Save changes to availability?" });

test("a creator who never set hours starts from the seeded week, and the first save creates the row", async ({ page }) => {
  const creator = await openAvailability(page, { saved: false });
  await jumpToDemoState(page.request, "c48");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Availability & pricing");
  await expect(page.getByRole("tab", { name: "Availability" })).toHaveAttribute("aria-selected", "true");
  await expect(block(page, "10:00 AM – 1:00 PM", "Monday")).toBeVisible();
  await expect(saveButton(page)).toBeEnabled();
  expect(await savedWeekly(creator.id)).toBeUndefined();

  await saveButton(page).click();
  await expect(page.getByRole("status").getByText("Availability saved · Your booked calls stay as they are")).toBeVisible();
  expect(await savedWeekly(creator.id)).toBeDefined();
  const [kabir] = await query<{ minutes: number }>(
    "select extract(epoch from starts_at - now()) / 60 as minutes from call where creator_id = $1 and seed_key = 'kabir'",
    [creator.id],
  );
  expect(Number(kabir?.minutes)).toBeCloseTo(135, 0);

  await page.reload();
  await expect(saveButton(page)).toBeDisabled();
});

test("days and blocks change at once, and a block that ends first or runs into another is refused", async ({ page }) => {
  await openAvailability(page, { saved: true });

  await page.getByRole("checkbox", { name: "Sunday" }).check();
  await expect(block(page, "10:00 AM – 6:00 PM", "Sunday")).toBeVisible();
  await page.getByRole("checkbox", { name: "Saturday" }).uncheck();
  await expect(block(page, "11:00 AM – 2:00 PM", "Saturday")).toBeHidden();
  await expect(saveButton(page)).toBeEnabled();

  await page.getByRole("button", { name: "Add hours on Monday" }).click();
  await page.getByRole("button", { name: "Start time: 7:00 PM" }).click();
  await expect(page.getByRole("option", { name: /^6:00 PM/ })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox", { name: "Start time" })).toBeHidden();
  await expect(page.getByRole("group", { name: "New hours on Monday" })).toBeVisible();

  await page.getByRole("button", { name: "End time: 9:00 PM" }).click();
  await page.getByRole("option", { name: "6:30 PM", exact: true }).click();
  await expect(rangeAlert(page)).toHaveText("End time must be after the start.");
  await expect(page.getByRole("button", { name: "Add these hours on Monday" })).toHaveAttribute("aria-disabled", "true");

  await page.getByRole("button", { name: "End time: 6:30 PM" }).click();
  await page.getByRole("option", { name: "9:30 PM", exact: true }).click();
  await page.getByRole("button", { name: "Add these hours on Monday" }).click();
  await expect(block(page, "7:00 – 9:30 PM", "Monday")).toBeVisible();

  await page.getByRole("button", { name: "Remove 7:00 – 9:30 PM on Monday" }).click();
  await expect(block(page, "7:00 – 9:30 PM", "Monday")).toBeHidden();

  await page.getByRole("button", { name: "Add hours on Wednesday" }).click();
  await page.getByRole("button", { name: "Start time: 7:00 PM" }).click();
  await page.getByRole("option", { name: "9:00 AM", exact: true }).click();
  await expect(rangeAlert(page)).toHaveText("That runs into your 10:00 AM – 6:00 PM hours.");
  await page.getByRole("group", { name: "New hours on Wednesday" }).getByRole("button", { name: "Cancel" }).click();
  await expect(rangeAlert(page)).toBeHidden();
});

test("copy fills the chosen days, and copying again marks days that already match", async ({ page }) => {
  await openAvailability(page, { saved: true });

  await page.getByRole("button", { name: "Copy Monday’s hours" }).click();
  const popover = page.getByRole("dialog", { name: "Copy Monday’s hours" });
  await expect(popover.getByRole("checkbox", { name: "Tuesday" })).toBeChecked();
  await expect(popover.getByRole("checkbox", { name: "Saturday" })).not.toBeChecked();
  await expect(popover.getByText("Turns it on")).toBeVisible();
  await popover.getByRole("button", { name: "Copy to 4 days" }).click();
  await expect(block(page, "3:00 – 6:00 PM", "Friday")).toBeVisible();

  await page.getByRole("button", { name: "Copy Tuesday’s hours" }).click();
  const again = page.getByRole("dialog", { name: "Copy Tuesday’s hours" });
  await expect(again.getByText("Mon, Wed, Thu and Fri already have these hours — nothing to copy there.")).toBeVisible();
  await expect(again.getByText("Same hours")).toHaveCount(4);
  await expect(again.getByRole("checkbox", { name: "Saturday" })).toBeChecked();
  await again.getByRole("button", { name: "Copy to Saturday" }).click();
  await expect(block(page, "10:00 AM – 1:00 PM", "Saturday")).toBeVisible();
});

test("unavailable days warn about booked calls inside them, and saved days off survive a reload", async ({ page }) => {
  const creator = await openAvailability(page, { saved: true });

  await page.getByRole("button", { name: "Add unavailable days" }).click();
  const modal = page.getByRole("dialog", { name: "Add unavailable days" });
  await expect(modal.getByRole("button", { name: "Add unavailable days" })).toBeDisabled();
  await pickCalendarDay(page, 2);
  await pickCalendarDay(page, 5);
  await expect(modal.getByText(/· 4 days unavailable$/)).toBeVisible();
  await expect(modal.getByText("2 booked calls fall on these days")).toBeVisible();
  await expect(modal.getByText("Ananya Rao")).toBeVisible();
  await expect(modal.getByText("Meera Iyer")).toBeVisible();
  await modal.getByLabel("Note for yourself (optional)").fill("Goa shoot");
  await modal.getByRole("button", { name: "Add unavailable days" }).click();
  await expect(modal).toBeHidden();
  await expect(page.getByText("Goa shoot", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /^Remove .*Travelling$/ }).click();
  await expect(page.getByText("Travelling", { exact: true })).toBeHidden();
  await saveButton(page).click();
  await expect(page.getByRole("status").getByText("Availability saved")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Goa shoot", { exact: true })).toBeVisible();
  await expect(page.getByText("Travelling", { exact: true })).toBeHidden();
  const [row] = await query<{ unavailable: { note: string }[] }>("select unavailable from availability where creator_id = $1", [creator.id]);
  expect(row?.unavailable.map((span) => span.note)).toEqual(["Goa shoot"]);
});

test("booking rules change and reset to the recommended values", async ({ page }) => {
  await openAvailability(page, { saved: true });

  await page.getByRole("button", { name: "Break between calls: 15 min" }).click();
  await page.getByRole("option", { name: "30 min" }).click();
  await page.getByRole("button", { name: "Notice before a booking: 24 hours" }).click();
  await page.getByRole("option", { name: "12 hours" }).click();
  await expect(page.getByRole("button", { name: "Break between calls: 30 min" })).toBeVisible();
  await expect(saveButton(page)).toBeEnabled();

  await page.getByRole("button", { name: "Reset to recommended" }).click();
  await expect(page.getByRole("button", { name: "Break between calls: 15 min" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Notice before a booking: 24 hours" })).toBeVisible();
  await expect(saveButton(page)).toBeDisabled();
});

test("save is disabled when clean, shows Saving while it saves, then the toast, and the hours survive a reload", async ({ page }) => {
  const creator = await openAvailability(page, { saved: true });
  await expect(saveButton(page)).toBeDisabled();

  await editWednesdayAndThursday(page);
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/bookings/availability**", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await saveButton(page).click();
  await expect(page.getByRole("button", { name: "Saving…" })).toHaveAttribute("aria-busy", "true");
  release();
  await expect(page.getByRole("status").getByText("Availability saved · Your booked calls stay as they are")).toBeVisible();
  await expect(saveButton(page)).toBeDisabled();

  await page.reload();
  await expect(block(page, "10:00 AM – 2:00 PM", "Wednesday")).toBeVisible();
  await expect(block(page, "2:00 – 6:00 PM", "Thursday")).toBeHidden();
  expect(await savedWeekly(creator.id)).toMatchObject({ wed: { enabled: true, ranges: [{ start: 600, end: 840 }] } });
});

test("leaving with unsaved changes asks first, and each answer does what it says", async ({ page }) => {
  const creator = await openAvailability(page, { saved: true });
  const home = page.getByRole("complementary").getByRole("link", { name: "Home" });

  await editWednesdayAndThursday(page);
  await home.click();
  await expect(unsavedDialog(page)).toContainText("You changed your weekly hours. If you leave now, these changes won’t be saved.");
  await unsavedDialog(page).getByRole("button", { name: "Keep editing" }).click();
  await expect(page).toHaveURL(/\/bookings\/availability/);
  await expect(block(page, "10:00 AM – 2:00 PM", "Wednesday")).toBeVisible();

  await page.evaluate(() => window.history.back());
  await expect(unsavedDialog(page)).toBeVisible();
  await unsavedDialog(page).getByRole("button", { name: "Keep editing" }).click();
  await expect(page).toHaveURL(/\/bookings\/availability/);

  await home.click();
  await unsavedDialog(page).getByRole("button", { name: "Discard" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await page.goto("/bookings/availability");
  await expect(block(page, "10:00 AM – 6:00 PM", "Wednesday")).toBeVisible();

  await editWednesdayAndThursday(page);
  await home.click();
  await unsavedDialog(page).getByRole("button", { name: "Save and leave" }).click();
  await expect(page).toHaveURL(/\/home$/);
  expect(await savedWeekly(creator.id)).toMatchObject({ wed: { enabled: true, ranges: [{ start: 600, end: 840 }] } });
});

test("a reload or tab close with unsaved changes gets the browser's own prompt", async ({ page }) => {
  await openAvailability(page, { saved: true });
  await page.getByRole("checkbox", { name: "Sunday" }).check();
  const prompt = page.waitForEvent("dialog");
  await page.close({ runBeforeUnload: true });
  const dialog = await prompt;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
});

test("switching to Pricing with unsaved changes asks first", async ({ page }) => {
  await openAvailability(page, { saved: true });
  await page.getByRole("checkbox", { name: "Saturday" }).uncheck();

  await page.getByRole("tab", { name: "Pricing" }).click();
  await expect(unsavedDialog(page)).toContainText("Save them before you switch to Pricing, or they’ll be lost.");
  await unsavedDialog(page).getByRole("button", { name: "Stay on Availability" }).click();
  await expect(page.getByRole("tab", { name: "Availability" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("tab", { name: "Pricing" }).click();
  await unsavedDialog(page).getByRole("button", { name: "Save availability" }).click();
  await expect(page.getByRole("tab", { name: "Pricing" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/\?tab=pricing$/);
  await expect(page.getByRole("status").getByText("Availability saved")).toBeVisible();
});

test("the Pricing tab saves a price per call type and length, and a new request uses it", async ({ page }) => {
  const creator = await openAvailability(page, { saved: true });
  await page.getByRole("tab", { name: "Pricing" }).click();
  const save = page.getByRole("button", { name: "Save prices" });
  await expect(save).toBeDisabled();

  const videoThirty = page.getByLabel("Video call, 30 min");
  await expect(videoThirty).toHaveValue("1,500");
  await videoThirty.fill("50");
  await save.click();
  await expect(page.getByText("Set at least ₹100.")).toBeVisible();
  await expect(videoThirty).toBeFocused();

  await videoThirty.fill("1800");
  await save.click();
  await expect(page.getByRole("status").getByText("Prices saved · New requests use these prices")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("tab", { name: "Pricing" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByLabel("Video call, 30 min")).toHaveValue("1,800");

  await expect(page.getByText("₹1,800")).toBeVisible();
  await page.getByRole("button", { name: "Send test request" }).click();
  await expect(page.getByRole("status").getByText(/^Test request sent · .+ pays ₹1,800$/)).toBeVisible();
  const requests = await query<{ price_rupees: number; kind: string; minutes: number }>(
    "select price_rupees, kind, minutes from call where creator_id = $1 and seed_key is null and status = 'requested'",
    [creator.id],
  );
  expect(requests).toEqual([{ price_rupees: 1800, kind: "video", minutes: 30 }]);

  await page.getByRole("status").getByRole("button", { name: "View" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  await expect(page.getByText("Isha Verma").first()).toBeVisible();
  await expect(page.getByText("₹1,800").first()).toBeVisible();
});

test("the tabs work from the keyboard", async ({ page }) => {
  await openAvailability(page, { saved: true });
  await page.getByRole("tab", { name: "Availability" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Pricing" })).toBeFocused();
  await expect(page.getByRole("tab", { name: "Pricing" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Call prices");
});

test("availability and pricing fit a phone with no sideways scroll @phone", async ({ page }) => {
  await openAvailability(page, { saved: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("tab", { name: "Pricing" }).click();
  await expect(page.getByLabel("Video call, 15 min")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
