/**
 * Screenshots each recipe at 1440 wide and diffs it against the Figma frame.
 *
 *   pnpm visual            every recipe
 *   pnpm visual c51        recipes whose frame name contains "c51"
 *
 * Frames up to 1024 px tall render at their own height. Taller frames render at a 1024 px viewport and are
 * captured full page, which is how the Figma draws a 1024 px sidebar beside a longer page. Output goes to
 * out/visual/<slug>/{actual,diff}.png and out/visual/summary.json. Frames come from figma-frames/, which
 * `pnpm visual:fetch` fills from the Figma file; set TRUTH_DIR to read them elsewhere and BASE_URL to test another
 * server. Exits non-zero when a recipe fails or passes its mismatch budget.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium, type Browser } from "@playwright/test";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { BASE_URL, refuseSharedDatabase } from "../e2e/support/env.ts";
import { closeTestDb } from "../e2e/support/test-account.ts";
import { RECIPES, type Recipe } from "../e2e/visual/recipes.ts";
import { FRAMES_DIR as TRUTH_DIR } from "./visual-frames.ts";

const ROOT = resolve(import.meta.dirname, "..");
const OUT_DIR = join(ROOT, "out/visual");
const VIEWPORT_WIDTH = 1440;
const MAX_VIEWPORT_HEIGHT = 1024;

type Result =
  | { status: "compared"; mismatchPercent: number; maxMismatchPercent: number; pass: boolean }
  | { status: "error"; message: string };

/**
 * Crops or pads a capture to the frame's size. Padding is white, the page's background, which is what a taller
 * window would show below the content: it matches where the frame is blank there and counts where it is not.
 */
function fitTo(image: PNG, width: number, height: number): PNG {
  const fitted = new PNG({ width, height });
  fitted.data.fill(255);
  PNG.bitblt(image, fitted, 0, 0, Math.min(width, image.width), Math.min(height, image.height), 0, 0);
  return fitted;
}

async function compare(browser: Browser, slug: string, recipe: Recipe): Promise<Result> {
  const truth = PNG.sync.read(await readFile(join(TRUTH_DIR, `${slug}.png`)));
  const context = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: VIEWPORT_WIDTH, height: Math.min(truth.height, MAX_VIEWPORT_HEIGHT) },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    timezoneId: "Asia/Kolkata",
  });
  try {
    const page = await context.newPage();
    await recipe.drive({ page });
    // Best effort: a recipe that holds a request open on purpose (C40 "Saving…") never goes idle.
    await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => undefined);
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const capture = PNG.sync.read(await page.screenshot({ fullPage: true, animations: "disabled", caret: "hide" }));

    const actual = fitTo(capture, truth.width, truth.height);
    const diff = new PNG({ width: truth.width, height: truth.height });
    const mismatched = pixelmatch(truth.data, actual.data, diff.data, truth.width, truth.height, { threshold: 0.1 });
    const mismatchPercent = Number(((mismatched / (truth.width * truth.height)) * 100).toFixed(3));

    const dir = join(OUT_DIR, slug);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "actual.png"), PNG.sync.write(actual));
    await writeFile(join(dir, "diff.png"), PNG.sync.write(diff));
    return {
      status: "compared",
      mismatchPercent,
      maxMismatchPercent: recipe.maxMismatchPercent,
      pass: mismatchPercent <= recipe.maxMismatchPercent,
    };
  } finally {
    await context.close();
  }
}

async function main(): Promise<number> {
  refuseSharedDatabase();
  const filter = process.argv[2] ?? "";
  const selected = Object.entries(RECIPES).filter(([slug]) => slug.includes(filter));
  if (selected.length === 0) {
    process.stderr.write(`No frame name contains "${filter}".\n`);
    return 1;
  }
  const missing = selected.filter(([slug]) => !existsSync(join(TRUTH_DIR, `${slug}.png`))).map(([slug]) => slug);
  if (missing.length > 0) {
    process.stderr.write(`${missing.length} frames are missing from ${TRUTH_DIR}. Run FIGMA_TOKEN=<token> pnpm visual:fetch first.\n`);
    return 1;
  }

  const browser = await chromium.launch();
  const results: Record<string, Result> = {};
  try {
    for (const [slug, recipe] of selected) {
      try {
        results[slug] = await compare(browser, slug, recipe);
      } catch (error) {
        results[slug] = { status: "error", message: error instanceof Error ? error.message : String(error) };
      }
      const result = results[slug];
      process.stdout.write(
        result.status === "compared"
          ? `${result.pass ? "pass" : "FAIL"}  ${result.mismatchPercent.toFixed(3)}% (max ${result.maxMismatchPercent}%)  ${slug}\n`
          : `ERROR ${slug}: ${result.message}\n`,
      );
    }
  } finally {
    await browser.close();
    await closeTestDb();
  }

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(
    join(OUT_DIR, "summary.json"),
    `${JSON.stringify({ generatedAt: new Date().toISOString(), baseUrl: BASE_URL, truthDir: TRUTH_DIR, frames: results }, null, 2)}\n`,
  );

  const values = Object.values(results);
  const failed = values.filter((result) => result.status === "error" || !result.pass).length;
  process.stdout.write(`${values.length} compared, ${failed} failed. Summary: out/visual/summary.json\n`);
  return failed === 0 ? 0 : 1;
}

process.exitCode = await main();
