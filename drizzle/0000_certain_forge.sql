CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "availability" (
	"creator_id" text PRIMARY KEY NOT NULL,
	"time_zone" text NOT NULL,
	"weekly" jsonb NOT NULL,
	"unavailable" jsonb NOT NULL,
	"break_minutes" integer NOT NULL,
	"notice_hours" integer NOT NULL,
	"book_ahead_days" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "availability_rules" CHECK ("availability"."break_minutes" >= 0 and "availability"."notice_hours" >= 0 and "availability"."book_ahead_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "avatar_draft" (
	"creator_id" text PRIMARY KEY NOT NULL,
	"avatar_webp" "bytea" NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "avatar_draft_size" CHECK (octet_length("avatar_draft"."avatar_webp") between 1 and 204800)
);
--> statement-breakpoint
CREATE TABLE "call" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creator_id" text NOT NULL,
	"seed_key" text,
	"status" text NOT NULL,
	"fan_name" text NOT NULL,
	"fan_handle" text NOT NULL,
	"fan_booked_before" integer DEFAULT 0 NOT NULL,
	"fan_since" timestamp with time zone NOT NULL,
	"fan_avatar_url" text,
	"fan_pronoun" text DEFAULT 'their' NOT NULL,
	"kind" text NOT NULL,
	"minutes" integer NOT NULL,
	"price_rupees" integer NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"competing_requests" integer DEFAULT 0 NOT NULL,
	"decline_reason" text,
	"decline_note" text,
	"send_booking_link" boolean,
	"refunded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "call_minutes" CHECK ("call"."minutes" in (15, 30, 45, 60)),
	CONSTRAINT "call_price" CHECK ("call"."price_rupees" >= 0),
	CONSTRAINT "call_fan_booked_before" CHECK ("call"."fan_booked_before" >= 0),
	CONSTRAINT "call_competing_requests" CHECK ("call"."competing_requests" >= 0),
	CONSTRAINT "call_fan_pronoun" CHECK ("call"."fan_pronoun" in ('her', 'his', 'their')),
	CONSTRAINT "call_declined_fields" CHECK (("call"."status" = 'declined') = (num_nonnulls("call"."decline_reason", "call"."decline_note", "call"."send_booking_link") = 3)
        and num_nonnulls("call"."decline_reason", "call"."decline_note", "call"."send_booking_link") in (0, 3)),
	CONSTRAINT "call_refund" CHECK (("call"."status" in ('declined', 'cancelled')) = ("call"."refunded_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "phone_otp" (
	"phone" text PRIMARY KEY NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_sent_at" timestamp with time zone NOT NULL,
	"window_started_at" timestamp with time zone NOT NULL,
	"window_sends" integer NOT NULL,
	CONSTRAINT "phone_otp_attempts" CHECK ("phone_otp"."attempts" >= 0)
);
--> statement-breakpoint
CREATE TABLE "pricing" (
	"creator_id" text NOT NULL,
	"kind" text NOT NULL,
	"minutes" integer NOT NULL,
	"price_rupees" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pricing_creator_id_kind_minutes_pk" PRIMARY KEY("creator_id","kind","minutes"),
	CONSTRAINT "pricing_minutes" CHECK ("pricing"."minutes" in (15, 30, 45, 60)),
	CONSTRAINT "pricing_price" CHECK ("pricing"."price_rupees" >= 0)
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"creator_id" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"username" text NOT NULL,
	"avatar_webp" "bytea" NOT NULL,
	"website_color" text DEFAULT 'purple' NOT NULL,
	"website_font" text DEFAULT 'geist' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_username_unique" UNIQUE("username"),
	CONSTRAINT "profile_avatar_size" CHECK (octet_length("profile"."avatar_webp") between 1 and 204800),
	CONSTRAINT "profile_username_format" CHECK ("profile"."username" ~ '^[a-z0-9][a-z0-9._]{2,29}$')
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"phone_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email"),
	CONSTRAINT "user_phone_number_unique" UNIQUE("phone_number")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability" ADD CONSTRAINT "availability_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "avatar_draft" ADD CONSTRAINT "avatar_draft_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call" ADD CONSTRAINT "call_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pricing" ADD CONSTRAINT "pricing_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_creator_id_user_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "call_creator_status_starts_idx" ON "call" USING btree ("creator_id","status","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "call_creator_seed_key_idx" ON "call" USING btree ("creator_id","seed_key");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");