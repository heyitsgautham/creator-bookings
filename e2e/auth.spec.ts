import { expect, test, type Page } from "@playwright/test";
import {
  FIGMA_PHONE,
  FIGMA_PHONE_E164,
  FIGMA_PHONE_PLACEHOLDER,
  dbRows,
  deleteAccount,
  deletePhoneAccount,
  endSession,
  existingSignedOutAccount,
  resetAuthLimits,
  squatPhonePlaceholder,
} from "./support/auth-fixtures.ts";
import { BASE_URL } from "./support/env.ts";
import { setUpBookings } from "./support/bookings-fixtures.ts";
import { closeTestDb, completeProfile, signUpCreator, uniqueEmail } from "./support/test-account.ts";

test.afterAll(closeTestDb);
test.beforeEach(resetAuthLimits);

const STRONG = "Creat0rs!demo";

async function openSignIn(page: Page) {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: "Welcome to Creators.app" })).toBeVisible();
}

async function continueWith(page: Page, email: string) {
  await openSignIn(page);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Continue with Email" }).click();
}

async function accountCount(email: string): Promise<number> {
  const [row] = await dbRows<{ count: string }>('select count(*) from "user" where email = $1', [email]);
  return Number(row?.count);
}

/** Reads the six-digit code from the demo-delivery toast. */
async function demoCode(page: Page): Promise<string> {
  const toast = page.getByRole("status");
  await expect(toast).toContainText("Demo only. Your code is");
  const code = /Your code is (\d{6})/.exec(await toast.innerText())?.[1];
  if (!code) throw new Error("The demo toast carried no code");
  return code;
}

async function sendCodeToFigmaPhone(page: Page) {
  await openSignIn(page);
  await page.getByRole("button", { name: "Use Mobile Number" }).click();
  await page.getByRole("textbox", { name: "Mobile number" }).fill(FIGMA_PHONE);
  await page.getByRole("button", { name: "Send Code" }).click();
  await expect(page.getByRole("heading", { name: "Enter verification code" })).toBeVisible();
}

test("the landing page's Sign In and Join as a Creator both open the sign-in card", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Lo-Fi Dummy Headline Goes Here" })).toBeVisible();
  await page.getByRole("link", { name: "Sign In" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Creators.app" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "Join as a Creator" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("the sign-in card's brand mark and backdrop are preloaded from the head", async ({ page }) => {
  const html = await (await page.request.get("/sign-in")).text();
  const head = html.slice(0, html.indexOf("</head>"));
  expect(head).toMatch(/<link rel="preload" as="image"[^>]*brand-mark\.png/);
  expect(head).toMatch(/<link rel="preload" as="image"[^>]*landing-backdrop\.png/);
  await openSignIn(page);
  await expect(page.locator('img[src*="brand-mark.png"]')).toHaveJSProperty("complete", true);
});

test("Continue with Email waits for text and rejects a malformed address", async ({ page }) => {
  await openSignIn(page);
  const submit = page.getByRole("button", { name: "Continue with Email" });
  await expect(submit).toBeDisabled();
  await page.getByRole("textbox", { name: "Email" }).fill("aanya.kapoor");
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Please enter a valid email address.");
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true");
});

test("a known email asks for the password, Edit and back keep the email, and a wrong password stays signed out", async ({ page }) => {
  const creator = await existingSignedOutAccount(page, uniqueEmail("known"));
  await continueWith(page, creator.email);
  await expect(page.getByRole("heading", { name: "Enter your password" })).toBeVisible();

  await page.getByRole("button", { name: `Edit email ${creator.email}` }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(creator.email);
  await page.getByRole("button", { name: "Continue with Email" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue(creator.email);

  await page.getByRole("button", { name: "Continue with Email" }).click();
  await page.getByRole("textbox", { name: "Password" }).fill("not-the-password1!");
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Incorrect password. Try again or reset it.");
  const response = await page.request.get("/home", { maxRedirects: 0 });
  expect(response.headers().location).toMatch(/\/sign-in$/);
});

test("the right password lands on Bookings and a reload keeps the creator signed in", async ({ page }) => {
  const creator = await existingSignedOutAccount(page, uniqueEmail("returning"));
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `ret${creator.id.slice(0, 6).toLowerCase()}` });
  await continueWith(page, creator.email);
  await page.getByRole("textbox", { name: "Password" }).fill(creator.password);
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  await page.reload();
  await expect(page).toHaveURL(/\/bookings$/);
});

test("too many wrong passwords in a minute are refused with a clear message", async ({ page }) => {
  const creator = await existingSignedOutAccount(page, uniqueEmail("limited"));
  await continueWith(page, creator.email);
  const password = page.getByRole("textbox", { name: "Password" });
  const alert = page.getByRole("main").getByRole("alert");
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await password.fill(`wrong-${attempt}!A`);
    await page.getByRole("button", { name: "Log In" }).click();
    await expect(alert).toBeVisible();
    if ((await alert.innerText()).startsWith("Too many attempts")) break;
  }
  await expect(alert).toHaveText("Too many attempts. Wait a minute and try again.");
});

test("a new email must pick a strong password, which creates the account and opens profile completion", async ({ page }) => {
  const email = uniqueEmail("new");
  await deleteAccount(email);
  await continueWith(page, email);
  await expect(page.getByRole("heading", { name: "Create a password" })).toBeVisible();

  const password = page.getByRole("textbox", { name: "Password" });
  const create = page.getByRole("button", { name: "Create Account" });
  await password.fill("weak123");
  await password.blur();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Password must be 8+ characters and include a letter, a number, and a symbol.",
  );
  await expect(create).toBeDisabled();
  expect(await accountCount(email)).toBe(0);

  await password.fill(STRONG);
  await expect(page.getByRole("main").getByRole("alert")).toBeHidden();
  await create.click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
  expect(await accountCount(email)).toBe(1);
});

test("a reset link from the demo toast changes the password", async ({ page }) => {
  const creator = await existingSignedOutAccount(page, uniqueEmail("reset"));
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `rst${creator.id.slice(0, 6).toLowerCase()}` });
  await continueWith(page, creator.email);
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByRole("button", { name: "Send Reset Link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await expect(page.getByText(`We've sent a password reset link to ${creator.email}.`)).toBeVisible();

  await page.getByRole("status").getByRole("button", { name: "Open link" }).click();
  await expect(page).toHaveURL(/\/reset-password\?token=/);
  const newPassword = "N3w-password!";
  await page.getByRole("textbox", { name: "Password" }).fill(newPassword);
  await page.getByRole("button", { name: "Save Password" }).click();
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();

  await page.getByRole("link", { name: "Back to Log In" }).click();
  await page.getByRole("textbox", { name: "Email" }).fill(creator.email);
  await page.getByRole("button", { name: "Continue with Email" }).click();
  await page.getByRole("textbox", { name: "Password" }).fill(creator.password);
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Incorrect password. Try again or reset it.");
  await page.getByRole("textbox", { name: "Password" }).fill(newPassword);
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
});

test("a reset link without a valid token says it has expired", async ({ page }) => {
  await page.goto("/reset-password?token=not-a-real-token");
  await page.getByRole("textbox", { name: "Password" }).fill(STRONG);
  await page.getByRole("button", { name: "Save Password" }).click();
  await expect(page.getByRole("heading", { name: "This reset link has expired" })).toBeVisible();
  await page.goto("/reset-password?error=INVALID_TOKEN");
  await expect(page.getByRole("heading", { name: "This reset link has expired" })).toBeVisible();
});

test("phone sign-in swaps forms, shows the demo code, and a new number goes to profile completion", async ({ page }) => {
  await deletePhoneAccount();
  await openSignIn(page);
  await page.getByRole("button", { name: "Use Mobile Number" }).click();
  await expect(page.getByRole("textbox", { name: "Mobile number" })).toHaveAttribute("placeholder", "+91 00000 00000");
  await page.getByRole("button", { name: "Use Email" }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();

  await sendCodeToFigmaPhone(page);
  await expect(page.getByRole("status")).toContainText("No SMS is connected, so this number's codes show only in this browser.");
  const code = await demoCode(page);

  const first = page.getByRole("textbox", { name: "Digit 1 of 6" });
  await expect(first).toHaveAttribute("inputmode", "numeric");
  await first.pressSequentially(code);
  await expect(page.getByRole("textbox", { name: "Digit 6 of 6" })).toBeFocused();
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
  await expect(page.getByText(/Demo only\. Your code is/)).toBeHidden();
});

test("the phone field groups the number as the creator types and drops everything else", async ({ page }) => {
  await openSignIn(page);
  await page.getByRole("button", { name: "Use Mobile Number" }).click();
  const field = page.getByRole("textbox", { name: "Mobile number" });
  await field.pressSequentially("98a765-43");
  await expect(field).toHaveValue("+91 98765 43");
  await field.pressSequentially("210");
  await expect(field).toHaveValue(FIGMA_PHONE);

  // An edit mid-number keeps the caret where the creator typed.
  await field.press("Home");
  for (let step = 0; step < 6; step += 1) await field.press("ArrowRight");
  await field.press("Backspace");
  await expect(field).toHaveValue("+91 97654 3210");
  await field.press("8");
  await expect(field).toHaveValue(FIGMA_PHONE);

  await field.fill("");
  await field.pressSequentially("+919876543210");
  await expect(field).toHaveValue(FIGMA_PHONE);
});

test("the code boxes take a paste, step back on Backspace, refuse a wrong code and hold the resend timer", async ({ page }) => {
  await deletePhoneAccount();
  await sendCodeToFigmaPhone(page);
  const code = await demoCode(page);
  const wrong = code === "000000" ? "111111" : "000000";
  const resend = page.getByRole("button", { name: /^Resend in 00:\d\d$/ });
  await expect(resend).toBeDisabled();

  const boxes = Array.from({ length: 6 }, (_, index) => page.getByRole("textbox", { name: `Digit ${index + 1} of 6` }));
  await boxes[0].focus();
  await page.evaluate((text) => {
    const data = new DataTransfer();
    data.setData("text", text);
    document.activeElement?.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, wrong);
  for (const [index, box] of boxes.entries()) await expect(box).toHaveValue(wrong[index]);
  await expect(boxes[5]).toBeFocused();

  await page.keyboard.press("Backspace");
  await expect(boxes[5]).toHaveValue("");
  await page.keyboard.press("Backspace");
  await expect(boxes[4]).toBeFocused();
  await expect(boxes[4]).toHaveValue("");
  await page.keyboard.type("00");

  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("That code didn't match. Try again.");
  for (const box of boxes) await expect(box).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: /^Resend in 00:\d\d$/ })).toBeDisabled();
});

test("five wrong codes use up the code", async ({ page }) => {
  await deletePhoneAccount();
  await sendCodeToFigmaPhone(page);
  const code = await demoCode(page);
  const wrong = code === "000000" ? "111111" : "000000";
  const first = page.getByRole("textbox", { name: "Digit 1 of 6" });
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await first.click();
    await first.pressSequentially(wrong);
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  }
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Too many wrong codes. Ask for a new one.");
});

test("a known phone number lands on Bookings", async ({ page }) => {
  await deletePhoneAccount();
  await sendCodeToFigmaPhone(page);
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
  const [user] = await dbRows<{ id: string; email: string }>('select id, email from "user" where phone_number = $1', [FIGMA_PHONE_E164]);
  if (!user) throw new Error("The phone sign-up created no user");
  await completeProfile({ ...user, password: "" }, { firstName: "Kiran", lastName: "Rao", username: `ph${user.id.slice(0, 6).toLowerCase()}` });

  await endSession(page);
  await resetAuthLimits();
  await sendCodeToFigmaPhone(page);
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
});

/** Asks for a code for the Figma phone and returns the server's answer as this browser receives it. */
async function sendCodeAnswer(page: Page): Promise<unknown> {
  const answer = page.waitForResponse((response) => response.url().endsWith("/api/auth/phone-otp/send"));
  await sendCodeToFigmaPhone(page);
  return (await answer).json();
}

test("a phone code shows only in the browser that created the account", async ({ page, browser }) => {
  await deletePhoneAccount();
  await sendCodeToFigmaPhone(page);
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);

  const elsewhere = await browser.newContext();
  const stranger = await elsewhere.newPage();
  await resetAuthLimits();
  const strangerAnswer = await sendCodeAnswer(stranger);
  expect(strangerAnswer).toMatchObject({ status: "sent", demoDelivery: null });
  await expect(stranger.getByText(`We sent a 6-digit code to ${FIGMA_PHONE}.`)).toBeVisible();
  await expect(stranger.getByRole("status")).not.toContainText("Your code is");
  await elsewhere.close();

  await endSession(page);
  await resetAuthLimits();
  const ownerAnswer = await sendCodeAnswer(page);
  expect(ownerAnswer).toMatchObject({ status: "sent", demoDelivery: { kind: "phone-otp" } });
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
});

test("a stranger's request leaves the owner's code and send allowance alone", async ({ page, browser }) => {
  await deletePhoneAccount();
  await sendCodeToFigmaPhone(page);
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
  await endSession(page);
  await resetAuthLimits();
  await sendCodeToFigmaPhone(page);
  const code = await demoCode(page);

  const elsewhere = await browser.newContext();
  await dbRows("update phone_otp set last_sent_at = now() - interval '1 minute' where phone = $1", [FIGMA_PHONE_E164]);
  await sendCodeAnswer(await elsewhere.newPage());
  await elsewhere.close();

  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(code);
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
});

test("a reset link shows in the browser only for an address that can't receive mail", async ({ page }) => {
  test.skip(!(process.env.RESEND_API_KEY && process.env.MAIL_FROM), "this server sends no email");
  // Resend's test inbox accepts mail without delivering it anywhere.
  const creator = await existingSignedOutAccount(page, "delivered@resend.dev");
  await continueWith(page, creator.email);
  await page.getByRole("button", { name: "Forgot password?" }).click();
  const answer = page.waitForResponse((response) => response.url().endsWith("/api/auth/request-password-reset"));
  await page.getByRole("button", { name: "Send Reset Link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  const body: unknown = await (await answer).json();
  expect(body).not.toHaveProperty("demoDelivery");
  await expect(page.getByRole("status").getByRole("button", { name: "Open link" })).toHaveCount(0);
  await deleteAccount(creator.email);
});

test("email sign-up, sign-in and reset refuse the address a phone account signs in with", async ({ page }) => {
  await deletePhoneAccount();
  for (const [path, data] of [
    ["sign-up/email", { email: FIGMA_PHONE_PLACEHOLDER, password: STRONG, name: "" }],
    ["sign-in/email", { email: FIGMA_PHONE_PLACEHOLDER, password: STRONG }],
    ["request-password-reset", { email: FIGMA_PHONE_PLACEHOLDER, redirectTo: "/reset-password" }],
    ["email-status", { email: FIGMA_PHONE_PLACEHOLDER.toUpperCase() }],
  ] as const) {
    const response = await page.request.post(`/api/auth/${path}`, { data, headers: { Origin: BASE_URL } });
    expect(response.status(), path).toBe(400);
    expect(await response.json(), path).toMatchObject({ code: "RESERVED_EMAIL" });
  }
  expect(await accountCount(FIGMA_PHONE_PLACEHOLDER)).toBe(0);

  await continueWith(page, FIGMA_PHONE_PLACEHOLDER);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("That address is reserved. Use your own email.");
});

test("a phone whose address an old account already holds gets a clear error, not a crash", async ({ page }) => {
  await squatPhonePlaceholder();
  await sendCodeToFigmaPhone(page);
  const answer = page.waitForResponse((response) => response.url().endsWith("/api/auth/phone-otp/verify"));
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  expect((await answer).status()).toBe(409);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("This number is linked to another account. Try a different number.");
  await deletePhoneAccount();
});

// .env.local decides whether the server has a Google client, so the test follows the same switch.
const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

test("Apple says it is not in the demo", async ({ page }) => {
  await openSignIn(page);
  await page.getByRole("button", { name: "Sign in with Apple" }).click();
  await expect(page.getByRole("status")).toHaveText(/Apple sign-in isn't available in this demo\./);
});

test("Google sends the creator to Google's account chooser when configured", async ({ page }) => {
  test.skip(!googleConfigured, "this server has no Google client");
  await openSignIn(page);
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.waitForURL(/accounts\.google\.com/);
});

test("Google says when it is not configured", async ({ page }) => {
  test.skip(googleConfigured, "this server has a Google client");
  await openSignIn(page);
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect(page.getByRole("status")).toHaveText(/Google sign-in isn't configured on this deployment\./);
});

test("signed-in visitors skip the sign-in card", async ({ page }) => {
  const creator = await signUpCreator(page.request, uniqueEmail("skip"));
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `skp${creator.id.slice(0, 6).toLowerCase()}` });
  await page.goto("/sign-in");
  await expect(page).toHaveURL(/\/bookings$/);
});

/** Every input value in the document, hidden ones included, since Activity keeps left routes in the DOM. */
async function inputValues(page: Page): Promise<string[]> {
  return page.evaluate(() => Array.from(document.querySelectorAll("input"), (input) => input.value));
}

async function signOutFromMenu(page: Page, fullName: string) {
  await page.getByRole("complementary").getByRole("button", { name: new RegExp(`^${fullName}`) }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Lo-Fi Dummy Headline Goes Here" })).toBeVisible();
}

test("after signing out, the tab holds nothing of the creator and the next person gets an empty card", async ({ page }) => {
  const creator = await existingSignedOutAccount(page, uniqueEmail("signout"));
  const username = `so${creator.id.slice(0, 6).toLowerCase()}`;
  await completeProfile(creator, { firstName: "Zubin", lastName: "Quayle", username });
  await setUpBookings(creator.id);

  await continueWith(page, creator.email);
  await page.getByRole("textbox", { name: "Password" }).fill(creator.password);
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  await expect(page.getByRole("main").getByText("Kabir").first()).toBeVisible();
  await expect.poll(() => inputValues(page), { message: "the hidden sign-in card kept the password" }).not.toContain(creator.password);

  await signOutFromMenu(page, "Zubin Quayle");
  const landing = await page.content();
  for (const trace of [creator.email, "Zubin", "Quayle", username, "Kabir", "Priya"]) {
    expect(landing, `the landing page still holds "${trace}"`).not.toContain(trace);
  }

  await page.getByRole("link", { name: "Sign In" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Creators.app" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveValue("");
  await expect(page.getByRole("button", { name: "Continue with Email" })).toBeDisabled();
  expect(await page.locator('input[type="password"]').count()).toBe(0);
  expect(await inputValues(page)).not.toContain(creator.email);
});

test("after a phone creator signs out, the next person gets an empty phone field and no code", async ({ page }) => {
  await deletePhoneAccount();
  await sendCodeToFigmaPhone(page);
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profile$/);
  const [user] = await dbRows<{ id: string; email: string }>('select id, email from "user" where phone_number = $1', [FIGMA_PHONE_E164]);
  if (!user) throw new Error("The phone sign-up created no user");
  await completeProfile({ ...user, password: "" }, { firstName: "Kiran", lastName: "Rao", username: `po${user.id.slice(0, 6).toLowerCase()}` });

  // A returning phone creator in the same browser: the session ends, the browser stays.
  await endSession(page);
  await resetAuthLimits();
  await sendCodeToFigmaPhone(page);
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(await demoCode(page));
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
  await expect(page.getByRole("main")).toBeVisible();
  await expect.poll(() => page.locator('input[aria-label^="Digit"]').count(), { message: "the hidden sign-in card kept the code" }).toBe(0);

  await signOutFromMenu(page, "Kiran Rao");
  await page.getByRole("link", { name: "Sign In" }).click();
  await page.getByRole("button", { name: "Use Mobile Number" }).click();
  await expect(page.getByRole("textbox", { name: "Mobile number" })).toHaveValue("");
  expect(await page.getByRole("textbox", { name: /^Digit \d of 6$/ }).count()).toBe(0);
  const values = await inputValues(page);
  expect(values.filter((value) => value !== "")).toEqual([]);
});

test("@phone the landing page and sign-in card fit a 390 px phone", async ({ page }) => {
  for (const path of ["/", "/sign-in"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }
  await expect(page.getByRole("button", { name: "Continue with Email" })).toBeVisible();
});

test("a reset for a real inbox says a real email is on its way and shows no link", async ({ page, request }) => {
  const creator = await signUpCreator(request, "delivered@resend.dev");
  await openSignIn(page);
  await continueWith(page, creator.email);
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByRole("button", { name: "Send Reset Link" }).click();
  await expect(page.getByRole("status")).toContainText("A real reset email is on its way to delivered@resend.dev.");
  await expect(page.getByRole("button", { name: "Open link" })).toBeHidden();
});
