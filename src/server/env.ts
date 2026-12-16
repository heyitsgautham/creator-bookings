import "server-only";
import * as z from "zod";

const schema = z
  .object({
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    BETTER_AUTH_URL: z.url(),
    DEMO_DELIVERY: z.enum(["on", "off"]).default("off"),
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    RESEND_API_KEY: z.string().startsWith("re_").optional(),
    MAIL_FROM: z.string().min(3).optional(),
  })
  .transform((raw) => ({
    databaseUrl: raw.DATABASE_URL,
    authSecret: raw.BETTER_AUTH_SECRET,
    appUrl: raw.BETTER_AUTH_URL,
    demoDelivery: raw.DEMO_DELIVERY === "on",
    google:
      raw.GOOGLE_CLIENT_ID && raw.GOOGLE_CLIENT_SECRET
        ? ({ enabled: true, clientId: raw.GOOGLE_CLIENT_ID, clientSecret: raw.GOOGLE_CLIENT_SECRET } as const)
        : ({ enabled: false } as const),
    mail:
      raw.RESEND_API_KEY && raw.MAIL_FROM
        ? ({ enabled: true, apiKey: raw.RESEND_API_KEY, from: raw.MAIL_FROM } as const)
        : ({ enabled: false } as const),
  }));

export type ServerEnv = z.output<typeof schema>;

let parsed: ServerEnv | undefined;

/** Server configuration, parsed once on first use so a missing variable names itself. */
export function serverEnv(): ServerEnv {
  parsed ??= schema.parse(process.env);
  return parsed;
}
