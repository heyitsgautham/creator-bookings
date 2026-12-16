import type { Page } from "@playwright/test";
import { bookingsAanya } from "../support/bookings-fixtures.ts";
import { jumpToDemoState } from "../support/test-account.ts";
import type { Recipe } from "./recipes.ts";

const ready = (maxMismatchPercent: number, why: string, drive: (page: Page) => Promise<void>): Recipe => ({
  status: "ready",
  maxMismatchPercent,
  why,
  drive: ({ page }) => drive(page),
});

async function openBookings(page: Page, state: "c1" | "c48" | "c50" = "c1"): Promise<void> {
  await bookingsAanya(page);
  if (state !== "c1") await jumpToDemoState(page.request, state);
  await page.goto("/bookings");
  await page.getByRole("heading", { name: "Kabir Singh" }).waitFor();
  await page.mouse.move(0, 0);
}

/** Keyed by the frame's file name in the truth folder, without .png. */
export const BOOKINGS_RECIPES: Record<string, Recipe> = {
  "c0-alt-bookings-first-time-intro-hero-get-started--3-6382": ready(1, "C0 before any hours are saved. Left: the creator photo in the sidebar where the Figma draws initials.", async (page) => {
    await bookingsAanya(page, { setUp: false });
    await page.goto("/bookings");
    await page.getByRole("link", { name: "Set up bookings" }).waitFor();
  }),
  "c1-calls-landing-fans--3-3860": ready(1.5, "C1. Left: dates, clock times and the creator's name come from the seed, relative to today.", (page) => openBookings(page)),
  "c23-calls-view-details-fan-request-side-panel--3-4092": ready(3.5, "C23's panel matches. Behind the scrim C23 draws Brands/Fans tabs, a brand-call button and right-rail tiles; built as a superset in round 2 they raised the ten-frame sum, so this build keeps C1.", async (page) => {
    await openBookings(page);
    await page.getByRole("button", { name: "View details of Priya Sharma’s request" }).click();
    await page.getByRole("dialog", { name: "Priya Sharma" }).waitFor();
    await page.mouse.move(0, 0);
  }),
  "c36-calls-decline-fan-modal--3-4641": ready(12.5, "C36's modal matches but sits 4 px above where C36 places it. Behind it C36 draws tabs, a brand-call button and a booking-link card without the stat cards; measured in round 2, they raise the ten-frame sum.", async (page) => {
    await openBookings(page);
    await page.getByRole("button", { name: "Decline Priya Sharma’s request" }).click();
    await page.getByRole("dialog", { name: "Decline Priya’s request?" }).waitFor();
    await page.mouse.move(0, 0);
  }),
  "c32-calls-after-decline-priya-refunded--3-4414": ready(10, "Toast matches. C32 also draws three right-rail tiles, the fan's quote and a check on Accept. In round 2 the tiles took C32 from 10.7 to 5.1 but cost C1, C48 and C50 about 8 points each, so C1 is kept.", async (page) => {
    await openBookings(page);
    await page.getByRole("button", { name: "Decline Priya Sharma’s request" }).click();
    await page.getByRole("button", { name: "Decline request" }).click();
    await page.getByText("Request declined · Priya is refunded ₹1,500").waitFor();
    await page.mouse.move(0, 0);
  }),
  "c49-calls-upcoming-call-more-menu--3-4941": ready(11.5, "The ⋯ menu opens 45 px under the list, where C49 draws it. C49 is drawn without the stat cards, so everything below them sits 182 px lower here.", async (page) => {
    await openBookings(page);
    await page.getByRole("button", { name: "More actions for the call with Kabir Singh" }).click();
    await page.getByRole("menuitem", { name: "Cancel all upcoming calls" }).waitFor();
    // Focus moves into the menu below the fold and scrolls to it; the frame is the page from the top.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
  }),
  "c48-calls-join-window-open-10-min-before--3-5189": ready(3.5, "C48 drops Priya's slot-conflict line that C1 shows, so everything below sits 30 px lower; times come from the seed.", (page) => openBookings(page, "c48")),
  "c50-calls-call-has-started-join-now--3-5424": ready(3.5, "C50 drops Priya's slot-conflict line that C1 shows, so everything below sits 30 px lower; times come from the seed.", (page) => openBookings(page, "c50")),
  "c51-any-page-upcoming-call-notification-10-min-before--3-5659": ready(1, "Home with the coming-up card. Left: Home is the active nav item where C51 highlights Bookings.", async (page) => {
    await bookingsAanya(page);
    await jumpToDemoState(page.request, "c48");
    await page.goto("/home");
    await page.getByRole("heading", { name: "Your call with Kabir is coming up" }).waitFor();
  }),
  "c51b-any-page-call-started-notification--3-5774": ready(1, "Home with the call-started card. Left: Home is the active nav item where C51b highlights Bookings.", async (page) => {
    await bookingsAanya(page);
    await jumpToDemoState(page.request, "c50");
    await page.goto("/home");
    await page.getByRole("heading", { name: "Kabir is waiting — your call has started" }).waitFor();
  }),
};
