import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { parseEmail } from "@/domain/contact";
import { toCreatorId } from "@/domain/ids";
import { MIN_PASSWORD_LENGTH } from "@/domain/password";
import { db } from "../db/client";
import * as schema from "../db/schema";
import { serverEnv } from "../env";
import { deliver } from "../outbox";
import { seedCreator } from "../seed/seed-creator";
import { demoDeliveryPlugin, parkDemoDelivery } from "./demo-delivery-plugin";
import { emailStatusPlugin } from "./email-status-plugin";
import { passwordPolicyPlugin } from "./password-policy-plugin";
import { isPhonePlaceholderEmail } from "./phone-identity";
import { phoneOtpPlugin } from "./phone-otp-plugin";

const env = serverEnv();

export const auth = betterAuth({
  appName: "Creators.app",
  baseURL: env.appUrl,
  secret: env.authSecret,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      rateLimit: schema.rateLimit,
    },
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }, request) => {
      const to = parseEmail(user.email);
      // A phone account's placeholder address can't receive mail, so a link for it would only reach the browser.
      if (to === null || isPhonePlaceholderEmail(to)) return;
      const result = await deliver({ kind: "password-reset", to, resetUrl: url });
      if (result.kind === "demo") parkDemoDelivery(request, result.delivery);
    },
  },
  socialProviders: env.google.enabled
    ? { google: { clientId: env.google.clientId, clientSecret: env.google.clientSecret, prompt: "select_account" } }
    : {},
  account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (created) => {
          await seedCreator({ creatorId: toCreatorId(created.id), now: created.createdAt });
        },
      },
    },
  },
  plugins: [passwordPolicyPlugin(), emailStatusPlugin(), phoneOtpPlugin(), demoDeliveryPlugin(), nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
