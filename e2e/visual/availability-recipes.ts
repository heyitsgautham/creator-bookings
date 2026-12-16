import type { Page } from "@playwright/test";
import { editWednesdayAndThursday, openAvailability, pickCalendarDay } from "../support/availability-page.ts";
import type { Recipe } from "./recipes.ts";

/*
 * Every availability frame renders the tabbed page from C41 and C42, so C5 to C40b, which draw a plain
 * "Availability" title with no tab row, sit 70 px lower than drawn below the header. Fixed test identity:
 * one email and username for all of these recipes, so other builders' recipes never release them. The
 * username is the one the frames' booking pill shows, creator.link/aisha.
 */
const IDENTITY = { email: "aanya.availability@example.com", username: "aisha" };

const saved = (page: Page) => openAvailability(page, { ...IDENTITY, saved: true });
/* C25 to C27 draw Save enabled before anything changed, which is the state of a creator's first setup. */
const firstSetup = (page: Page) => openAvailability(page, { ...IDENTITY, saved: false });

export const AVAILABILITY_RECIPES = {
  "c5-calls-availability-pricing-availability-tab--3-6514": {
    status: "ready",
    maxMismatchPercent: 4.6,
    why: "Tab row from C41 moves everything below the header 70 px down; with that shift removed about 1.3% differs: glyph edges, the “& pricing” title, the creator’s own avatar and name, and the Barter status line wrapping instead of running past the card.",
    drive: async ({ page }) => {
      await saved(page);
    },
  },
  "c25-availability-add-hours-inline-edit--3-6140": {
    status: "ready",
    maxMismatchPercent: 4.4,
    why: "Tab row shift as in C5; C25 also draws an older sidebar and no Barter card.",
    drive: async ({ page }) => {
      await saved(page);
      await page.getByRole("button", { name: "Add hours on Monday" }).click();
      await page.getByRole("button", { name: "Start time: 7:00 PM" }).click();
    },
  },
  "c26-availability-copy-hours-popover--3-5893": {
    status: "ready",
    maxMismatchPercent: 5.3,
    why: "Tab row shift as in C5; C26 also draws an older sidebar and no Barter card.",
    drive: async ({ page }) => {
      await firstSetup(page);
      await page.getByRole("button", { name: "Copy Monday’s hours" }).click();
    },
  },
  "c26b-availability-copy-again-days-already-match--3-6744": {
    status: "ready",
    maxMismatchPercent: 5.3,
    why: "Tab row shift as in C5; C26b also draws an older sidebar, no Barter card, and “Reset” for “Reset to recommended”.",
    drive: async ({ page }) => {
      await saved(page);
      await page.getByRole("button", { name: "Copy Monday’s hours" }).click();
      await page.getByRole("button", { name: "Copy to 4 days" }).click();
      await page.getByRole("button", { name: "Copy Tuesday’s hours" }).click();
    },
  },
  "c27-availability-add-unavailable-days-modal--3-7970": {
    status: "ready",
    maxMismatchPercent: 2.85,
    why: "Dates follow today, so the month grid, the picked days and the booked calls differ from October 2026; the modal itself matches.",
    drive: async ({ page }) => {
      await firstSetup(page);
      await page.getByRole("button", { name: "Add unavailable days" }).click();
      await pickCalendarDay(page, 2);
      await pickCalendarDay(page, 5);
      const note = page.getByLabel("Note for yourself (optional)");
      await note.fill("Goa shoot");
      await note.blur();
    },
  },
  "c40-availability-save-saving--3-7002": {
    status: "ready",
    maxMismatchPercent: 4.4,
    why: "Tab row shift as in C5; C40 draws an older sidebar and no Barter card. The save request is held so the button stays on Saving.",
    drive: async ({ page }) => {
      await saved(page);
      await editWednesdayAndThursday(page);
      await page.route("**/bookings/availability**", (route) => {
        if (route.request().method() !== "POST") return route.continue();
        return new Promise<void>(() => undefined);
      });
      await page.getByRole("button", { name: "Save availability" }).click();
      await page.getByRole("button", { name: "Saving…" }).waitFor();
    },
  },
  "c40b-availability-save-changes-saved-toast--3-7215": {
    status: "ready",
    maxMismatchPercent: 4.4,
    why: "Tab row shift as in C5; C40b also leaves out the Barter card. The booking pill steps aside while the toast shows, as drawn.",
    drive: async ({ page }) => {
      await saved(page);
      await editWednesdayAndThursday(page);
      await page.getByRole("button", { name: "Save availability" }).click();
      await page.getByRole("status").getByText("Availability saved").waitFor();
    },
  },
  "c41-availability-unsaved-changes-modal--3-7424": {
    status: "ready",
    maxMismatchPercent: 1.3,
    why: "Same layout as drawn; C41 has no Barter card in the right column, and the page keeps the one C5 draws.",
    drive: async ({ page }) => {
      await saved(page);
      await editWednesdayAndThursday(page);
      await page.getByRole("complementary").getByRole("link", { name: "Home" }).click();
      await page.getByRole("dialog", { name: "Save changes to availability?" }).waitFor();
    },
  },
  "c42-availability-switching-tab-with-unsaved-changes-modal--3-7660": {
    status: "ready",
    maxMismatchPercent: 1.3,
    why: "Same layout as drawn; C42 has no Barter card in the right column, and the page keeps the one C5 draws.",
    drive: async ({ page }) => {
      await saved(page);
      await editWednesdayAndThursday(page);
      await page.getByRole("tab", { name: "Pricing" }).click();
      await page.getByRole("dialog", { name: "Save changes to availability?" }).waitFor();
    },
  },
} satisfies Record<string, Recipe>;
