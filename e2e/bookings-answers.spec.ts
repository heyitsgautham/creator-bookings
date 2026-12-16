import { expect, test, type Page } from "@playwright/test";
import { bookingsCreator, callStatusByFan, seededCall, sendTestRequests } from "./support/bookings-fixtures.ts";
import { closeTestDb } from "./support/test-account.ts";

/*
 * How the server answers Accept, Decline and Undo when the request cannot simply go through: a slot someone
 * else already holds, two tabs racing, a tampered id, and the undo window.
 */

test.afterAll(closeTestDb);

const requestCard = (page: Page, name: string) => page.getByRole("article", { name });
const upcomingRow = (page: Page, name: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, level: 3 }) });
const accept = (page: Page, name: string) => page.getByRole("button", { name: `Accept ${name}’s request` });

test("two requests for one time: the first one accepted gets the slot and the other is refused", async ({ page }) => {
  const creator = await bookingsCreator(page);
  await sendTestRequests(page, 2);
  await page.goto("/bookings");

  await accept(page, "Isha Verma").click();
  await expect(page.getByRole("status")).toContainText("Request accepted · Isha’s call is booked");
  await expect(upcomingRow(page, "Isha Verma")).toBeVisible();

  await accept(page, "Dev Malhotra").click();
  const toast = page.getByRole("status");
  await expect(toast).toContainText("That time is already booked");
  await expect(toast).toContainText(/It clashes with your .* call with Isha/);
  await expect(requestCard(page, "Dev Malhotra")).toBeVisible();
  expect(await callStatusByFan(creator.id, "Dev Malhotra")).toBe("requested");

  await page.reload();
  await expect(requestCard(page, "Dev Malhotra")).toBeVisible();
  await expect(upcomingRow(page, "Dev Malhotra")).toBeHidden();
  await expect(upcomingRow(page, "Isha Verma")).toBeVisible();
});

test("two tabs accepting clashing requests at the same moment book only one of them", async ({ page, browser }) => {
  const creator = await bookingsCreator(page);
  await sendTestRequests(page, 2);
  const otherContext = await browser.newContext();
  await otherContext.addCookies(await page.context().cookies());
  const otherTab = await otherContext.newPage();
  await Promise.all([page.goto("/bookings"), otherTab.goto("/bookings")]);
  await Promise.all([accept(page, "Isha Verma").waitFor(), accept(otherTab, "Dev Malhotra").waitFor()]);

  await Promise.all([accept(page, "Isha Verma").click(), accept(otherTab, "Dev Malhotra").click()]);
  const answer = /Request accepted|That time is already booked/;
  await expect(page.getByRole("status")).toContainText(answer);
  await expect(otherTab.getByRole("status")).toContainText(answer);

  const statuses = [await callStatusByFan(creator.id, "Isha Verma"), await callStatusByFan(creator.id, "Dev Malhotra")];
  expect(statuses.sort()).toEqual(["requested", "upcoming"]);
  await otherContext.close();
});

test("an answer carrying a malformed call id gets a typed refusal, not a server error", async ({ page }) => {
  const creator = await bookingsCreator(page);
  await page.goto("/bookings");

  for (const body of ["[{}]", '[{"callId":123}]', '[{"callId":"abc"}]']) {
    await page.route("**/bookings", async (route) => {
      if (route.request().method() === "POST") await route.continue({ postData: body });
      else await route.continue();
    });
    const answered = page.waitForResponse((response) => response.request().method() === "POST");
    await accept(page, "Rohan Mehta").click();
    expect((await answered).status(), body).toBe(200);
    await expect(page.getByRole("status")).toContainText("Couldn’t answer that request");
    await expect(requestCard(page, "Rohan Mehta")).toBeVisible();
    await page.unroute("**/bookings");
  }
  expect((await seededCall(creator.id, "rohan")).status).toBe("requested");
});

test("the decline toast keeps Undo for the whole undo window, then leaves", async ({ page }) => {
  await page.clock.install();
  const creator = await bookingsCreator(page);
  await page.goto("/bookings");

  await page.getByRole("button", { name: "Decline Rohan Mehta’s request" }).click();
  await page.getByRole("button", { name: "Decline request" }).click();
  const toast = page.getByRole("status");
  await expect(toast).toContainText("Rohan is refunded ₹800");
  await page.clock.fastForward("01:30");
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(toast).toContainText("Rohan’s request is back");
  expect((await seededCall(creator.id, "rohan")).status).toBe("requested");

  await page.getByRole("button", { name: "Decline Rohan Mehta’s request" }).click();
  await page.getByRole("button", { name: "Decline request" }).click();
  await expect(toast).toContainText("Rohan is refunded ₹800");
  await page.clock.fastForward("02:01");
  await expect(toast.getByRole("button", { name: "Undo" })).toBeHidden();
});
