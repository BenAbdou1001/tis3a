CREATE TYPE "public"."calc_method_enum" AS ENUM('isna', 'mwl', 'egyptian', 'umm_al_qura', 'karachi', 'dubai', 'kuwait', 'qatar', 'singapore', 'turkey', 'tehran', 'moonsighting', 'algeria');--> statement-breakpoint
CREATE TYPE "public"."high_lat_rule_enum" AS ENUM('middle_of_the_night', 'seventh_of_the_night', 'twilight_angle');--> statement-breakpoint
CREATE TYPE "public"."madhab_enum" AS ENUM('shafi', 'hanafi');--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"email_verified_at" timestamp with time zone,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"google_sub" text,
	"password_hash" text,
	"locale" text DEFAULT 'ar' NOT NULL,
	"onboarded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_google_sub_unique" UNIQUE("google_sub"),
	CONSTRAINT "users_email_lowercase" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_display_name_length" CHECK (char_length("users"."display_name") between 1 and 80)
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"lat" numeric(8, 5),
	"lng" numeric(8, 5),
	"city" text,
	"country_code" char(2),
	"timezone" text,
	"calc_method" "calc_method_enum" DEFAULT 'isna' NOT NULL,
	"madhab" "madhab_enum" DEFAULT 'shafi' NOT NULL,
	"high_lat_rule" "high_lat_rule_enum" DEFAULT 'middle_of_the_night' NOT NULL,
	"week_start_dow" smallint DEFAULT 0 NOT NULL,
	"weekly_target_minutes" integer DEFAULT 1140 NOT NULL,
	"theme" text DEFAULT 'system' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_settings_week_start_dow" CHECK ("user_settings"."week_start_dow" between 0 and 6),
	CONSTRAINT "user_settings_weekly_target" CHECK ("user_settings"."weekly_target_minutes" between 60 and 4200),
	CONSTRAINT "user_settings_theme" CHECK ("user_settings"."theme" in ('light', 'dark', 'system'))
);
--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;