import "server-only";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint } from "better-auth/api";
import { eq } from "drizzle-orm";
import * as z from "zod";
import { db } from "../db/client";
import { user } from "../db/schema";

/**
 * Step 3a asks whether an email has an account, to choose between "Enter your password" and
 * "Create a password". It answers only exists or new, and the auth rate limiter caps it per IP.
 */
const emailStatus = createAuthEndpoint(
  "/email-status",
  { method: "POST", body: z.object({ email: z.email().max(254) }) },
  async (ctx) => {
    const [found] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, ctx.body.email.trim().toLowerCase()))
      .limit(1);
    return ctx.json({ status: found ? ("exists" as const) : ("new" as const) });
  },
);

export function emailStatusPlugin() {
  return {
    id: "email-status",
    endpoints: { emailStatus },
    rateLimit: [{ pathMatcher: (path) => path === "/email-status", window: 60, max: 20 }],
  } satisfies BetterAuthPlugin;
}
