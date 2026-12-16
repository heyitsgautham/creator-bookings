import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { CALL_KINDS, DECLINE_REASONS, FAN_PRONOUNS } from "../../domain/call";
import { WEBSITE_COLORS, WEBSITE_FONTS } from "../../domain/website";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/* better-auth tables. Property names are the field names better-auth reads. */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** E.164, set only by the phone OTP plugin after a verified code. */
  phoneNumber: text("phone_number").unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* App tables. Every row belongs to one creator and cascades with the user. */

export const profile = pgTable(
  "profile",
  {
    creatorId: text("creator_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    username: text("username").notNull().unique(),
    /** The cropped 256 px avatar, at most 200 KB. */
    avatarWebp: bytea("avatar_webp").notNull(),
    websiteColor: text("website_color", { enum: WEBSITE_COLORS }).notNull().default("purple"),
    websiteFont: text("website_font", { enum: WEBSITE_FONTS }).notNull().default("geist"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check("profile_avatar_size", sql`octet_length(${table.avatarWebp}) between 1 and 204800`),
    check("profile_username_format", sql`${table.username} ~ '^[a-z0-9][a-z0-9._]{2,29}$'`),
  ],
);

/**
 * The photo a creator saved on profile completion, before the profile row exists. "Save Photo" writes it here,
 * and "Continue" moves it into profile.avatar_webp and deletes this row in the same transaction.
 */
export const avatarDraft = pgTable(
  "avatar_draft",
  {
    creatorId: text("creator_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The cropped 256 px avatar, at most 200 KB. */
    avatarWebp: bytea("avatar_webp").notNull(),
    updatedAt: updatedAt(),
  },
  (table) => [check("avatar_draft_size", sql`octet_length(${table.avatarWebp}) between 1 and 204800`)],
);

export const CALL_STATUSES = ["requested", "upcoming", "declined", "cancelled"] as const;

export const call = pgTable(
  "call",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    creatorId: text("creator_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Names a row the sign-up seed created, so the seed stays idempotent and the demo states can find Kabir. */
    seedKey: text("seed_key"),
    status: text("status", { enum: CALL_STATUSES }).notNull(),
    fanName: text("fan_name").notNull(),
    fanHandle: text("fan_handle").notNull(),
    fanBookedBefore: integer("fan_booked_before").notNull().default(0),
    fanSince: timestamp("fan_since", { withTimezone: true }).notNull(),
    fanAvatarUrl: text("fan_avatar_url"),
    /** The fan's possessive, for copy like "Priya gets her ₹1,500 back". */
    fanPronoun: text("fan_pronoun", { enum: FAN_PRONOUNS }).notNull().default("their"),
    kind: text("kind", { enum: CALL_KINDS }).notNull(),
    minutes: integer("minutes").notNull(),
    priceRupees: integer("price_rupees").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull(),
    /** The fan's message with the request. */
    note: text("note").notNull().default(""),
    /** Requests from other fans for the same slot. */
    competingRequests: integer("competing_requests").notNull().default(0),
    declineReason: text("decline_reason", { enum: DECLINE_REASONS }),
    declineNote: text("decline_note"),
    sendBookingLink: boolean("send_booking_link"),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("call_creator_status_starts_idx").on(table.creatorId, table.status, table.startsAt),
    uniqueIndex("call_creator_seed_key_idx").on(table.creatorId, table.seedKey),
    check("call_minutes", sql`${table.minutes} in (15, 30, 45, 60)`),
    check("call_price", sql`${table.priceRupees} >= 0`),
    check("call_fan_booked_before", sql`${table.fanBookedBefore} >= 0`),
    check("call_competing_requests", sql`${table.competingRequests} >= 0`),
    check("call_fan_pronoun", sql`${table.fanPronoun} in ('her', 'his', 'their')`),
    check(
      "call_declined_fields",
      sql`(${table.status} = 'declined') = (num_nonnulls(${table.declineReason}, ${table.declineNote}, ${table.sendBookingLink}) = 3)
        and num_nonnulls(${table.declineReason}, ${table.declineNote}, ${table.sendBookingLink}) in (0, 3)`,
    ),
    check(
      "call_refund",
      sql`(${table.status} in ('declined', 'cancelled')) = (${table.refundedAt} is not null)`,
    ),
  ],
);

export const availability = pgTable(
  "availability",
  {
    creatorId: text("creator_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    timeZone: text("time_zone").notNull(),
    /** WeeklyHours as stored JSON. Read and write it only through server/availability-codec. */
    weekly: jsonb("weekly").notNull(),
    /** UnavailableSpan[] as stored JSON. Read and write it only through server/availability-codec. */
    unavailable: jsonb("unavailable").notNull(),
    breakMinutes: integer("break_minutes").notNull(),
    noticeHours: integer("notice_hours").notNull(),
    bookAheadDays: integer("book_ahead_days").notNull(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "availability_rules",
      sql`${table.breakMinutes} >= 0 and ${table.noticeHours} >= 0 and ${table.bookAheadDays} > 0`,
    ),
  ],
);

export const pricing = pgTable(
  "pricing",
  {
    creatorId: text("creator_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: CALL_KINDS }).notNull(),
    minutes: integer("minutes").notNull(),
    priceRupees: integer("price_rupees").notNull(),
    updatedAt: updatedAt(),
  },
  (table) => [
    primaryKey({ columns: [table.creatorId, table.kind, table.minutes] }),
    check("pricing_minutes", sql`${table.minutes} in (15, 30, 45, 60)`),
    check("pricing_price", sql`${table.priceRupees} >= 0`),
  ],
);

/** One live sign-in code per phone, stored only as an HMAC. */
export const phoneOtp = pgTable(
  "phone_otp",
  {
    phone: text("phone").primaryKey(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }).notNull(),
    windowStartedAt: timestamp("window_started_at", { withTimezone: true }).notNull(),
    windowSends: integer("window_sends").notNull(),
  },
  (table) => [check("phone_otp_attempts", sql`${table.attempts} >= 0`)],
);
