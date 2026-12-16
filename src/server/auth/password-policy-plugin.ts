import "server-only";
import { defineErrorCodes, type BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import * as z from "zod";
import { checkPassword } from "@/domain/password";

export const PASSWORD_POLICY_ERROR_CODES = defineErrorCodes({
  WEAK_PASSWORD: "Password must be 8+ characters and include a letter, a number, and a symbol.",
});

const PASSWORD_FIELDS = new Map<string, "password" | "newPassword">([
  ["/sign-up/email", "password"],
  ["/reset-password", "newPassword"],
  ["/change-password", "newPassword"],
]);

const body = z.object({ password: z.string().optional(), newPassword: z.string().optional() });

/** Enforces the sign-up rule on the server for every path that sets a password. */
export function passwordPolicyPlugin() {
  return {
    id: "password-policy",
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path !== undefined && PASSWORD_FIELDS.has(ctx.path),
          handler: createAuthMiddleware(async (ctx) => {
            const field = PASSWORD_FIELDS.get(ctx.path);
            const parsed = body.safeParse(ctx.body);
            const password = field && parsed.success ? parsed.data[field] : undefined;
            if (password === undefined || !checkPassword(password).ok) {
              throw APIError.from("BAD_REQUEST", PASSWORD_POLICY_ERROR_CODES.WEAK_PASSWORD);
            }
          }),
        },
      ],
    },
    $ERROR_CODES: PASSWORD_POLICY_ERROR_CODES,
  } satisfies BetterAuthPlugin;
}
