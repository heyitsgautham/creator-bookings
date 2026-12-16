import { resolve } from "node:path";

/**
 * Where `pnpm visual:fetch` saves the Figma frames and `pnpm visual` reads them: figma-frames/ at the repo root,
 * which git ignores, or TRUTH_DIR when it is set.
 */
export const FRAMES_DIR = resolve(import.meta.dirname, "..", process.env.TRUTH_DIR ?? "figma-frames");
