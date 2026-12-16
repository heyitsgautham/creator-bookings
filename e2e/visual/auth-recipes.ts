import type { Page } from "@playwright/test";
import {
  CROP_PHOTO,
  FIGMA_PHONE,
  blurActive,
  deleteAccount,
  deletePhoneAccount,
  existingSignedOutAccount,
  failServerActions,
  hideDemoToast,
  oversizedPng,
  releaseUsername,
  resetAuthLimits,
} from "../support/auth-fixtures.ts";
import { completeProfile, signUpCreator, uniqueEmail } from "../support/test-account.ts";
import type { Recipe } from "./recipes.ts";

const RETURNING = "aanya@example.com";
const NEW_CREATOR = "new.creator@example.com";

/* Text glyphs render about a pixel apart between Figma and Chrome, so even a matching screen keeps a small budget. */
const ready = (maxMismatchPercent: number, why: string, drive: (page: Page) => Promise<void>): Recipe => ({
  status: "ready",
  maxMismatchPercent,
  why,
  drive: ({ page }) => drive(page),
});

async function openSignIn(page: Page): Promise<void> {
  await resetAuthLimits();
  await page.goto("/sign-in");
  await page.getByRole("textbox", { name: "Email" }).waitFor();
}

async function continueWithEmail(page: Page, email: string): Promise<void> {
  await openSignIn(page);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("button", { name: "Continue with Email" }).click();
}

async function passwordStep(page: Page): Promise<void> {
  await existingSignedOutAccount(page, RETURNING);
  await continueWithEmail(page, RETURNING);
  await page.getByRole("heading", { name: "Enter your password" }).waitFor();
}

async function createStep(page: Page): Promise<void> {
  await deleteAccount(NEW_CREATOR);
  await continueWithEmail(page, NEW_CREATOR);
  await page.getByRole("heading", { name: "Create a password" }).waitFor();
}

async function phoneStart(page: Page): Promise<void> {
  await openSignIn(page);
  await page.getByRole("button", { name: "Use Mobile Number" }).click();
  await page.getByRole("textbox", { name: "Mobile number" }).waitFor();
}

async function otpStep(page: Page): Promise<void> {
  await deletePhoneAccount();
  await phoneStart(page);
  await page.getByRole("textbox", { name: "Mobile number" }).fill(FIGMA_PHONE);
  await page.getByRole("button", { name: "Send Code" }).click();
  await page.getByRole("heading", { name: "Enter verification code" }).waitFor();
  await hideDemoToast(page);
}

async function typeCode(page: Page, code: string): Promise<void> {
  await page.getByRole("textbox", { name: "Digit 1 of 6" }).pressSequentially(code);
}

const FIGMA_USERNAME = "aanya";

/** A freshly signed-up creator on profile completion. The Figma's username is freed unless the recipe wants it taken. */
async function openProfile(page: Page, options: { keepUsername?: boolean } = {}): Promise<void> {
  if (!options.keepUsername) await releaseUsername(FIGMA_USERNAME);
  await signUpCreator(page.request, uniqueEmail("profile"));
  await page.goto("/onboarding/profile");
  await page.getByRole("textbox", { name: "First Name" }).waitFor();
}

async function fillProfile(page: Page, options: { freeUsername?: boolean } = {}): Promise<void> {
  if (options.freeUsername !== false) await openProfile(page);
  await page.getByRole("textbox", { name: "First Name" }).fill("Aanya");
  await page.getByRole("textbox", { name: "Last Name" }).fill("Kapoor");
  await page.getByRole("textbox", { name: "Username" }).fill(FIGMA_USERNAME);
  await blurActive(page);
}

async function openCrop(page: Page): Promise<void> {
  await fillProfile(page);
  await page.locator('input[type="file"]').setInputFiles(CROP_PHOTO);
  await page.getByRole("heading", { name: "Crop your photo" }).waitFor();
  await page.getByRole("img", { name: "Your photo" }).waitFor();
  await blurActive(page);
}

/** Every frame the auth builder owns: landing, sign-in, profile completion and the website preview. */
export const AUTH_RECIPES = {
  "landing-page-lo-fi-dummy--1-1604": ready(0.5, "Static page; only glyph edges differ.", async (page) => {
    await page.goto("/");
  }),
  "3a-sign-in-or-sign-up-creator-acc-001--1-1527": ready(1, "Card over the veiled landing screenshot.", async (page) => {
    await openSignIn(page);
    await blurActive(page);
  }),
  "3a-sign-in-or-sign-up-creator-filled-active--1-1770": ready(
    6,
    "The Figma draws this one card 49 px lower than 3a and 3a Error; the build keeps 3a's position for every 3a state.",
    async (page) => {
      await openSignIn(page);
      await page.getByRole("textbox", { name: "Email" }).fill(RETURNING);
      await blurActive(page);
    },
  ),
  "3a-sign-in-or-sign-up-creator-error-invalid-email--1-2686": ready(1, "Malformed email submitted.", async (page) => {
    await continueWithEmail(page, "aanya.kapoor");
    await page.getByText("Please enter a valid email address.").waitFor();
    await blurActive(page);
  }),
  "3a-sign-in-or-sign-up-via-phone-creator-acc-001a--1-1647": ready(1, "Phone form, empty.", async (page) => {
    await phoneStart(page);
    await blurActive(page);
  }),
  "3a-sign-in-or-sign-up-via-phone-creator-filled-active--1-1793": ready(1, "Phone form, filled.", async (page) => {
    await phoneStart(page);
    await page.getByRole("textbox", { name: "Mobile number" }).fill(FIGMA_PHONE);
    await blurActive(page);
  }),
  "3b-continue-with-email-existing-account-acc-001--1-1550": ready(1, "Password step for an existing account.", async (page) => {
    await passwordStep(page);
    await blurActive(page);
  }),
  "3b-continue-with-email-existing-account-filled-active--1-1809": ready(1, "Eight characters typed.", async (page) => {
    await passwordStep(page);
    await page.getByRole("textbox", { name: "Password" }).fill("password");
    await blurActive(page);
  }),
  "3b-continue-with-email-existing-account-error-incorrect-password--1-2606": ready(
    1,
    "A real failed sign-in.",
    async (page) => {
      await passwordStep(page);
      await page.getByRole("textbox", { name: "Password" }).fill("password");
      await page.getByRole("button", { name: "Log In" }).click();
      await page.getByText("Incorrect password. Try again or reset it.").waitFor();
      await blurActive(page);
    },
  ),
  "3b-recovery-1-reset-password-request-acc-006--1-2561": ready(1, "Forgot password opened.", async (page) => {
    await passwordStep(page);
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await page.getByRole("heading", { name: "Reset your password" }).waitFor();
  }),
  "3b-recovery-2-check-your-inbox-acc-006--1-2573": ready(
    1,
    "A real reset request. The demo toast carrying the link is hidden, since the Figma assumes a real inbox.",
    async (page) => {
      await passwordStep(page);
      await page.getByRole("button", { name: "Forgot password?" }).click();
      await page.getByRole("button", { name: "Send Reset Link" }).click();
      await page.getByRole("heading", { name: "Check your inbox" }).waitFor();
      await hideDemoToast(page);
      await blurActive(page);
    },
  ),
  "3c-continue-with-email-new-account-acc-001--1-1567": ready(1, "Create-password step for a new email.", async (page) => {
    await createStep(page);
    await blurActive(page);
  }),
  "3c-continue-with-email-new-account-filled-active--1-1826": ready(1, "A strong eight-character password.", async (page) => {
    await createStep(page);
    await page.getByRole("textbox", { name: "Password" }).fill("Creat0r!");
    await blurActive(page);
  }),
  "3c-continue-with-email-new-account-error-weak-password--1-2586": ready(1, "weak123, then the field loses focus.", async (page) => {
    await createStep(page);
    await page.getByRole("textbox", { name: "Password" }).fill("weak123");
    await blurActive(page);
    await page.getByText("Password must be 8+ characters").waitFor();
  }),
  "3e-otp-verification-acc-004--1-1628": ready(
    1,
    "A real code sent; the demo toast is hidden and the timer reads 00:30 or 00:29.",
    async (page) => {
      await otpStep(page);
      await blurActive(page);
    },
  ),
  "3e-otp-verification-filled-active--1-1863": ready(1, "The Figma's digits typed box to box.", async (page) => {
    await otpStep(page);
    await typeCode(page, "482916");
    await blurActive(page);
  }),
  "3e-otp-verification-error-incorrect-code--1-2626": ready(1, "A real wrong code verified.", async (page) => {
    await otpStep(page);
    await typeCode(page, "482916");
    await page.getByRole("button", { name: "Verify" }).click();
    await page.getByText("That code didn't match. Try again.").waitFor();
    await blurActive(page);
  }),
  "3f-profile-completion-creator-pro-001--1-1583": ready(1, "A new creator's empty profile.", async (page) => {
    await openProfile(page);
  }),
  "3f-profile-completion-creator-filled-active--1-1842": ready(1, "Names and a free username typed.", async (page) => {
    await fillProfile(page);
  }),
  "3f-profile-completion-creator-error-username-taken--1-2654": ready(
    1,
    "Another creator holds aanya, so the live check shows the error and the free suggestions.",
    async (page) => {
      const holder = await existingSignedOutAccount(page, "aanya.holder@example.com");
      await completeProfile(holder, { firstName: "Aanya", lastName: "Holder", username: FIGMA_USERNAME });
      await openProfile(page, { keepUsername: true });
      await fillProfile(page, { freeUsername: false });
      await page.getByText("This username is already taken.").waitFor();
      await page.getByRole("button", { name: "Use aanya.kapoor" }).waitFor();
    },
  ),
  "3f-profile-completion-creator-upload-error-invalid-file--1-1680": ready(1, "A PNG over 5 MB picked.", async (page) => {
    await fillProfile(page);
    await page.locator('input[type="file"]').setInputFiles(oversizedPng());
    await page.getByText("This file is too large.").waitFor();
  }),
  "3f-profile-completion-creator-upload-error-invalid-file--1-1704": ready(0.5, "Continue without a photo.", async (page) => {
    await fillProfile(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByText("A profile photo is required").waitFor();
  }),
  "3f-profile-completion-creator-crop-photo-upload-failed--1-1728": ready(
    0.75,
    "The upload request really fails. The Figma shrinks the avatar behind this dialog to 64 px; the build keeps 90 px.",
    async (page) => {
      await openCrop(page);
      await failServerActions(page);
      await page.getByRole("button", { name: "Save Photo" }).click();
      await page.getByRole("button", { name: "Try Again" }).waitFor();
    },
  ),
  "3f-profile-completion-creator-crop-photo-after-upload--1-2506": ready(
    0.6,
    "The Figma's photo in the cropper at zoom 1; its slider knob sits a quarter along, the build's starts at the left.",
    async (page) => {
      await openCrop(page);
    },
  ),
  "3f-profile-completion-creator-pro-002--1-1888": ready(1, "The cropped photo saved.", async (page) => {
    await openCrop(page);
    await page.getByRole("button", { name: "Save Photo" }).click();
    await page.getByRole("button", { name: "Replace Photo" }).waitFor();
  }),
  "3g-your-website-preview-customize-new--1-1909": ready(
    1.8,
    "The preview shows the creator's own name and photo where the Figma shows its sample creator.",
    async (page) => {
      const creator = await signUpCreator(page.request, uniqueEmail("website"));
      await releaseUsername(FIGMA_USERNAME);
      await completeProfile(creator, { firstName: "Aanya", lastName: "Kapoor", username: FIGMA_USERNAME });
      await page.goto("/onboarding/website");
      await page.getByRole("heading", { name: "Make it yours" }).waitFor();
    },
  ),
} satisfies Record<string, Recipe>;
