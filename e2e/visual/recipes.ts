import type { Page } from "@playwright/test";
import { AUTH_RECIPES } from "./auth-recipes.ts";
import { AVAILABILITY_RECIPES } from "./availability-recipes.ts";
import { BOOKINGS_RECIPES } from "./bookings-recipes.ts";

export type RecipeContext = { page: Page };

/**
 * How to drive the app into one Figma frame's state. scripts/visual-diff.ts screenshots and diffs every recipe;
 * a recipe passes while its mismatch stays at or under maxMismatchPercent.
 */
export type Recipe = { status: "ready"; maxMismatchPercent: number; why: string; drive: (context: RecipeContext) => Promise<void> };

/** Keyed by the frame's file name in the truth folder, without .png. */
export const RECIPES: Record<string, Recipe> = {
  ...AUTH_RECIPES,
  ...BOOKINGS_RECIPES,
  ...AVAILABILITY_RECIPES,
};
