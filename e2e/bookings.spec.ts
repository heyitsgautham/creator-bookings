import { expect, test, type Page } from "@playwright/test";
import { ageRefund, bookingsCreator, seededCall, seededCallId, setUpBookings } from "./support/bookings-fixtures.ts";
import { closeTestDb, completeProfile, jumpToDemoState, signUpCreator } from "./support/test-account.ts";

test.afterAll(closeTestDb);

const requestCard = (page: Page, name: string) => page.getByRole("article", { name });
const upcomingRow = (page: Page, name: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, level: 3 }) });

test("a signed-out visitor is sent to sign in from Bookings and Past calls", async ({ page }) => {
  for (const path of ["/bookings", "/bookings/past"]) {
    const response = await page.request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toMatch(/\/sign-in$/);
  }
});

test("a creator who never set hours sees the intro, and both buttons open Availability", async ({ page }) => {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `c0${creator.id.slice(0, 8).toLowerCase()}` });
  await page.goto("/bookings");

  await expect(page.getByRole("heading", { name: "Get paid for your time, and let brands come to you" })).toBeVisible();
  await expect(page.getByText("0 of 2 done")).toBeVisible();
  await expect(page.getByRole("link", { name: "Set up bookings" })).toHaveAttribute("href", "/bookings/availability");
  await expect(page.getByRole("link", { name: "Set hours & prices" })).toHaveAttribute("href", "/bookings/availability");

  await setUpBookings(creator.id);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Needs your response" })).toBeVisible();
});

test("Bookings shows the seeded requests and calls with live countdowns", async ({ page }) => {
  await page.clock.install();
  await bookingsCreator(page);
  await page.goto("/bookings");

  await expect(requestCard(page, "Priya Sharma").getByText("Respond in 22h")).toBeVisible();
  await expect(requestCard(page, "Rohan Mehta").getByText("Respond in 40h")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Needs your response" }).locator("..")).toContainText("2");
  await expect(upcomingRow(page, "Kabir Singh").getByText("Starts in 2h 15m")).toBeVisible();
  await expect(page.getByRole("region", { name: "Next call" })).toContainText("in 2h 15m");
  await expect(page.getByRole("heading", { name: "Upcoming" }).locator("..")).toContainText("3");

  await page.clock.fastForward("02:00");
  await expect(upcomingRow(page, "Kabir Singh").getByText("Starts in 2h 13m")).toBeVisible();
  await expect(page.getByRole("region", { name: "Next call" })).toContainText("in 2h 13m");
});

test("View details opens the request panel, which closes on the button, Escape and a click outside", async ({ page }) => {
  await bookingsCreator(page);
  await page.goto("/bookings");

  const panel = page.getByRole("dialog", { name: "Priya Sharma" });
  const open = () => page.getByRole("button", { name: "View details of Priya Sharma’s request" }).click();

  await open();
  await expect(panel).toBeVisible();
  await expect(panel).toContainText("₹1,500 paid");
  await expect(panel).toContainText("Message from Priya");
  await panel.getByRole("button", { name: "Close details" }).click();
  await expect(panel).toBeHidden();

  await open();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  await open();
  await expect(panel).toBeVisible();
  await page.mouse.click(200, 500);
  await expect(panel).toBeHidden();
});

test("Accept moves a request into Upcoming and it stays there after a reload", async ({ page }) => {
  const creator = await bookingsCreator(page);
  await page.goto("/bookings");

  await page.getByRole("button", { name: "Accept Rohan Mehta’s request" }).click();
  await expect(page.getByRole("status")).toContainText("Request accepted · Rohan’s call is booked");
  await expect(requestCard(page, "Rohan Mehta")).toBeHidden();
  await expect(upcomingRow(page, "Rohan Mehta")).toBeVisible();
  expect((await seededCall(creator.id, "rohan")).status).toBe("upcoming");

  await page.reload();
  await expect(upcomingRow(page, "Rohan Mehta")).toBeVisible();
  await expect(requestCard(page, "Rohan Mehta")).toBeHidden();
});

test("Declining stores the answer, refunds the fan, and Undo restores the request exactly", async ({ page }) => {
  const creator = await bookingsCreator(page);
  await page.goto("/bookings");

  await page.getByRole("button", { name: "Decline Priya Sharma’s request" }).click();
  const modal = page.getByRole("dialog", { name: "Decline Priya’s request?" });
  await expect(modal).toBeVisible();
  await expect(modal.getByRole("radio", { name: "I’m not available then" })).toBeChecked();
  await expect(modal.getByRole("checkbox", { name: /Send my booking link/ })).toBeChecked();
  await expect(modal.getByRole("textbox", { name: "Message for Priya" })).toBeFocused();
  await expect(modal).toContainText("Priya gets her ₹1,500 back automatically.");

  await modal.getByText("Not something I offer").click();
  await modal.getByRole("textbox", { name: "Message for Priya" }).fill("x".repeat(320));
  await expect(modal.getByText("300 / 300")).toBeVisible();
  await modal.getByRole("textbox", { name: "Message for Priya" }).fill("Only doing voice calls this month.");
  await modal.getByRole("checkbox", { name: /Send my booking link/ }).uncheck();
  await modal.getByRole("button", { name: "Decline request" }).click();

  await expect(modal).toBeHidden();
  await expect(requestCard(page, "Priya Sharma")).toBeHidden();
  const toast = page.getByRole("status");
  await expect(toast).toContainText("Request declined · Priya is refunded ₹1,500");
  expect(await seededCall(creator.id, "priya")).toMatchObject({
    status: "declined",
    declineReason: "not-offered",
    declineNote: "Only doing voice calls this month.",
    sendBookingLink: false,
    refunded: true,
  });

  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(requestCard(page, "Priya Sharma")).toBeVisible();
  await expect(requestCard(page, "Priya Sharma").getByText("Respond in 22h")).toBeVisible();
  expect(await seededCall(creator.id, "priya")).toMatchObject({
    status: "requested",
    declineReason: null,
    declineNote: null,
    sendBookingLink: null,
    refunded: false,
  });
  await page.reload();
  await expect(requestCard(page, "Priya Sharma")).toBeVisible();
});

test("Undo is refused once the decline is old", async ({ page }) => {
  const creator = await bookingsCreator(page);
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Decline Rohan Mehta’s request" }).click();
  await page.getByRole("button", { name: "Decline request" }).click();
  const toast = page.getByRole("status");
  await expect(toast).toContainText("Rohan is refunded ₹800");

  await ageRefund(creator.id, "rohan", 3);
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(toast).toContainText("Too late to undo");
  expect((await seededCall(creator.id, "rohan")).status).toBe("declined");
  await expect(requestCard(page, "Rohan Mehta")).toBeHidden();
});

test("every ⋯ opens C49's menu under the list, and Cancel all upcoming calls asks first, then cancels and refunds", async ({ page }) => {
  const creator = await bookingsCreator(page);
  await page.goto("/bookings");

  const kabirMore = page.getByRole("button", { name: "More actions for the call with Kabir Singh" });
  const menu = page.getByRole("menu", { name: "Upcoming calls" });
  await kabirMore.click();
  await expect(kabirMore).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("menuitem", { name: "Cancel all upcoming calls" })).toBeFocused();
  const list = page.getByRole("heading", { name: "Upcoming" }).locator("..").locator("..").getByRole("list");
  const [listBox, menuBox] = [await list.boundingBox(), await menu.boundingBox()];
  expect(menuBox && listBox && menuBox.y - (listBox.y + listBox.height)).toBeCloseTo(45, 0);
  expect(menuBox && listBox && menuBox.x - listBox.x).toBeCloseTo(287, 0);

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(kabirMore).toBeFocused();

  await kabirMore.click();
  await page.getByRole("menuitem", { name: "Cancel all upcoming calls" }).click();
  const confirm = page.getByRole("dialog", { name: "Cancel all upcoming calls?" });
  await expect(confirm).toContainText("3 calls · ₹3,800 goes back to fans");
  await confirm.getByRole("button", { name: "Keep calls" }).click();
  await expect(confirm).toBeHidden();
  expect((await seededCall(creator.id, "kabir")).status).toBe("upcoming");

  await page.getByRole("button", { name: "More actions for the call with Ananya Rao" }).click();
  await expect(menu).toBeVisible();
  await page.getByRole("heading", { name: "Bookings", level: 1 }).click();
  await expect(menu).toBeHidden();

  await page.getByRole("button", { name: "More actions for the call with Ananya Rao" }).click();
  await page.getByRole("menuitem", { name: "Cancel all upcoming calls" }).click();
  await confirm.getByRole("button", { name: "Cancel 3 calls" }).click();
  await expect(page.getByRole("status")).toContainText("3 calls cancelled · ₹3,800 refunded");
  await expect(page.getByText("No calls booked yet.")).toBeVisible();

  for (const key of ["kabir", "ananya", "meera"]) {
    expect(await seededCall(creator.id, key)).toMatchObject({ status: "cancelled", refunded: true });
  }
  for (const key of ["arjun", "sana", "priya", "rohan"]) {
    expect((await seededCall(creator.id, key)).refunded).toBe(false);
  }
  await page.reload();
  await expect(page.getByText("No calls booked yet.")).toBeVisible();
});

test("the demo states move Kabir's call into the join window and then live", async ({ page }) => {
  await bookingsCreator(page);
  await jumpToDemoState(page.request, "c48");
  await page.goto("/bookings");

  const kabir = upcomingRow(page, "Kabir Singh");
  await expect(kabir.getByText("Starts in 8 min")).toBeVisible();
  const nextCall = page.getByRole("region", { name: "Next call" });
  await expect(nextCall).toContainText("in 8 min");
  await nextCall.getByRole("button", { name: "Join call" }).click();
  const lobby = page.getByRole("dialog", { name: "Kabir’s lobby" });
  await expect(lobby).toContainText("The video room isn’t part of this demo");
  await lobby.getByRole("button", { name: "Got it" }).click();
  await expect(lobby).toBeHidden();
  await expect(page.getByRole("heading", { name: "Your call with Kabir is coming up" })).toBeHidden();

  await jumpToDemoState(page.request, "c50");
  await page.reload();
  await expect(kabir.getByText("Live", { exact: true })).toBeVisible();
  await expect(nextCall).toContainText("Started 2 min ago");
  await kabir.getByRole("button", { name: "Join the call with Kabir Singh now" }).click();
  await expect(lobby).toBeVisible();
});

test("the coming-up card shows on other pages, and Remind me in 5 min brings it back 5 minutes later", async ({ page }) => {
  await page.clock.install();
  await bookingsCreator(page);
  await jumpToDemoState(page.request, "c48");
  await page.goto("/home");

  const card = page.getByRole("region", { name: "Your call with Kabir is coming up" });
  await expect(card).toContainText("Starts in 8 min");
  await card.getByRole("button", { name: "Remind me in 5 min" }).click();
  await expect(card).toBeHidden();

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Meher");
  await expect(card).toBeHidden();

  await page.clock.fastForward("04:50");
  await expect(card).toBeHidden();
  await page.clock.fastForward("00:15");
  await expect(card).toBeVisible();
  await expect(card).toContainText("Starts in 3 min");

  await card.getByRole("button", { name: "Open lobby" }).click();
  await expect(page.getByRole("dialog", { name: "Kabir’s lobby" })).toBeVisible();
});

test("the call-started card shows once the call is live and Dismiss keeps it away", async ({ page }) => {
  await bookingsCreator(page);
  await jumpToDemoState(page.request, "c50");
  await page.goto("/messages");

  const card = page.getByRole("region", { name: "Kabir is waiting — your call has started" });
  await expect(card).toContainText("Live now");
  await card.getByRole("button", { name: "Dismiss", exact: true }).click();
  await expect(card).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
  await expect(card).toBeHidden();
});

test("Past calls lists finished, declined and cancelled calls", async ({ page }) => {
  await bookingsCreator(page);
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Decline Priya Sharma’s request" }).click();
  await page.getByRole("button", { name: "Decline request" }).click();
  await expect(page.getByRole("status")).toContainText("Priya is refunded");

  await page.getByRole("link", { name: "Past calls" }).click();
  await expect(page.getByRole("heading", { name: "Past calls", level: 1 })).toBeVisible();
  const list = page.getByRole("list");
  await expect(list.getByRole("listitem").filter({ hasText: "Priya Sharma" })).toContainText("Declined · refunded");
  await expect(list.getByRole("listitem").filter({ hasText: "Arjun Nair" })).toContainText("Completed");
  await expect(list.getByRole("listitem").filter({ hasText: "Sana Qureshi" })).toContainText("Completed");
  await page.getByRole("link", { name: "Bookings" }).first().click();
  await expect(page).toHaveURL(/\/bookings$/);
});

test("one creator cannot answer another creator's request, even with its id", async ({ page, browser }) => {
  const owner = await bookingsCreator(page);
  const ownersPriya = await seededCallId(owner.id, "priya");

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  const other = await bookingsCreator(otherPage);
  const othersPriya = await seededCallId(other.id, "priya");
  await otherPage.goto("/bookings");

  // Swap the other creator's own call id for the owner's in the server action request.
  await otherPage.route("**/bookings", async (route) => {
    const body = route.request().postData();
    if (route.request().method() === "POST" && body?.includes(othersPriya)) {
      await route.continue({ postData: body.replaceAll(othersPriya, ownersPriya) });
      return;
    }
    await route.continue();
  });
  await otherPage.getByRole("button", { name: "Accept Priya Sharma’s request" }).click();
  await expect(otherPage.getByRole("status")).toContainText("That request was already answered");

  expect((await seededCall(owner.id, "priya")).status).toBe("requested");
  expect((await seededCall(other.id, "priya")).status).toBe("requested");
  await otherContext.close();
});

test("Bookings, its dialogs and Past calls fit a phone @phone", async ({ page }) => {
  await bookingsCreator(page);
  for (const path of ["/bookings", "/bookings/past"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
  await page.goto("/bookings");
  await page.getByRole("button", { name: "View details of Priya Sharma’s request" }).click();
  await expect(page.getByRole("dialog", { name: "Priya Sharma" })).toBeInViewport();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Decline Priya Sharma’s request" }).click();
  const modal = page.getByRole("dialog", { name: "Decline Priya’s request?" });
  await expect(modal.getByRole("button", { name: "Decline request" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("the first-time intro fits a phone @phone", async ({ page }) => {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `p0${creator.id.slice(0, 8).toLowerCase()}` });
  await page.goto("/bookings");
  await expect(page.getByRole("link", { name: "Set up bookings" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
