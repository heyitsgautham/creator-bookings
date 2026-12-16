/**
 * Exports the Figma frames that `pnpm visual` diffs against, from the public Figma file, through the REST API.
 *
 *   FIGMA_TOKEN=<token> pnpm visual:fetch        every frame that has a recipe
 *   FIGMA_TOKEN=<token> pnpm visual:fetch c26    frames whose name contains "c26"
 *
 * FIGMA_TOKEN is your own personal access token, with read access to file content
 * (figma.com > Settings > Security > Personal access tokens). Frames land at 1x in figma-frames/, which git
 * ignores, so the design never ships with the repo. `pnpm visual` reads that folder by default.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import * as z from "zod";
import { FRAMES_DIR } from "./visual-frames.ts";
import { RECIPES } from "../e2e/visual/recipes.ts";

/** The assignment's Figma file: figma.com/design/YdyFaMZAga19l4V4gWkBpF/Assignment */
const FILE_KEY = "YdyFaMZAga19l4V4gWkBpF";
/** Figma renders each batch on its servers; small batches stay well inside its render timeout. */
const BATCH_SIZE = 8;

const imagesResponse = z.object({ err: z.string().nullable().optional(), images: z.record(z.string(), z.string().nullable()) });

/** A recipe's key ends in the frame's node id, so "c5-…--3-6514" is node 3:6514. */
function nodeIdOf(slug: string): string {
  const match = /--(\d+)-(\d+)$/.exec(slug);
  if (!match) throw new Error(`Frame name ${slug} does not end in its node id, like --3-6514.`);
  return `${match[1]}:${match[2]}`;
}

async function figma(path: string, token: string): Promise<unknown> {
  const response = await fetch(`https://api.figma.com/v1/${path}`, { headers: { "X-Figma-Token": token } });
  if (response.status === 403) throw new Error("Figma refused FIGMA_TOKEN (403). Check the token and its file content read scope.");
  if (response.status === 429) throw new Error("Figma's rate limit was hit (429). Wait a minute and run it again.");
  if (!response.ok) throw new Error(`Figma answered ${response.status} for ${path.split("?")[0]}.`);
  return response.json();
}

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Downloading a rendered frame failed with ${response.status}.`);
  return Buffer.from(await response.arrayBuffer());
}

async function main(): Promise<number> {
  const token = process.env.FIGMA_TOKEN;
  if (!token) {
    process.stderr.write("Set FIGMA_TOKEN to a Figma personal access token. See the comment at the top of this script.\n");
    return 1;
  }
  const filter = process.argv[2] ?? "";
  const slugs = Object.keys(RECIPES).filter((slug) => slug.includes(filter));
  if (slugs.length === 0) {
    process.stderr.write(`No frame name contains "${filter}".\n`);
    return 1;
  }

  await mkdir(FRAMES_DIR, { recursive: true });
  for (let start = 0; start < slugs.length; start += BATCH_SIZE) {
    const batch = slugs.slice(start, start + BATCH_SIZE);
    const ids = batch.map(nodeIdOf);
    const { err, images } = imagesResponse.parse(await figma(`images/${FILE_KEY}?ids=${ids.join(",")}&format=png&scale=1`, token));
    if (err) throw new Error(`Figma could not render frames: ${err}`);
    for (const [index, slug] of batch.entries()) {
      const url = images[ids[index] ?? ""];
      if (!url) throw new Error(`Figma rendered nothing for ${slug}.`);
      await writeFile(join(FRAMES_DIR, `${slug}.png`), await download(url));
      process.stdout.write(`saved ${slug}.png\n`);
    }
  }
  process.stdout.write(`${slugs.length} frames in ${FRAMES_DIR}\n`);
  return 0;
}

process.exitCode = await main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  return 1;
});
