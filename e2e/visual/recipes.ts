import type { Page } from "@playwright/test";
import { AUTH_RECIPES } from "./auth-recipes.ts";
import { AVAILABILITY_RECIPES } from "./availability-recipes.ts";
import { BOOKINGS_RECIPES } from "./bookings-recipes.ts";

export type RecipeContext = { page: Page };

/**
 * How to drive the app into one Figma frame's state. "ready" recipes are screenshotted and diffed by
 * scripts/visual-diff.ts; a recipe passes while its mismatch stays at or under maxMismatchPercent.
 * "todo" recipes name the feature that owns the screen and are skipped until it lands.
 */
export type Recipe =
  | { status: "ready"; maxMismatchPercent: number; why: string; drive: (context: RecipeContext) => Promise<void> }
  | { status: "todo"; owner: "auth" | "onboarding" | "bookings" };

/** Keyed by the frame's file name in the truth folder, without .png. */
export const RECIPES: Record<string, Recipe> = {
  ...AUTH_RECIPES,
  ...BOOKINGS_RECIPES,
  ...AVAILABILITY_RECIPES,
};
