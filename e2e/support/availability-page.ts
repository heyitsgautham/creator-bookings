import type { Page } from "@playwright/test";
import { completeProfile, signUpCreator, type TestCreator } from "./test-account.ts";

/**
 * A signed-in creator on Availability, named as the Figma names her. With `saved`, the seeded hours are saved
 * once through the real Save button, so the page opens clean as C5 does.
 */
export async function openAvailability(
  page: Page,
  options: { email?: string; username?: string; saved: boolean },
): Promise<TestCreator> {
  const creator = await signUpCreator(page.request, options.email);
  await completeProfile(creator, { firstName: "Aanya", lastName: "Kapoor", username: options.username ?? `aanya${creator.id.slice(0, 6).toLowerCase()}` });
  await page.goto("/bookings/availability");
  if (options.saved) {
    await page.getByRole("button", { name: "Save availability" }).click();
    await page.getByRole("status").getByText("Availability saved").waitFor();
    await page.reload();
  }
  await page.getByRole("heading", { name: "Weekly hours" }).waitFor();
  return creator;
}

/** The C40 edit: Wednesday ends at 2:00 PM and Thursday drops its afternoon block. */
export async function editWednesdayAndThursday(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Change 10:00 AM – 6:00 PM on Wednesday" }).click();
  await page.getByRole("button", { name: "End time: 6:00 PM" }).click();
  await page.getByRole("option", { name: "2:00 PM", exact: true }).click();
  await page.getByRole("button", { name: "Save these hours on Wednesday" }).click();
  await page.getByRole("button", { name: "Remove 2:00 – 6:00 PM on Thursday" }).click();
}

/** The aria-label the C27 calendar gives a date some days from today, in IST: "Fri, Dec 18". */
export function calendarDayLabel(daysFromToday: number): string {
  const day = new Date(Date.now() + daysFromToday * 86_400_000);
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "Asia/Kolkata" }).format(day);
}

/** Picks a day in the C27 calendar, paging months forward until it shows. */
export async function pickCalendarDay(page: Page, daysFromToday: number): Promise<void> {
  const day = page.getByRole("dialog").getByRole("button", { name: calendarDayLabel(daysFromToday), exact: true });
  for (let attempt = 0; attempt < 3 && !(await day.isVisible()); attempt += 1) {
    await page.getByRole("dialog").getByRole("button", { name: "Next month" }).click();
  }
  await day.click();
}
