CREATE TYPE "public"."block_enum" AS ENUM('before_fajr', 'after_fajr', 'before_dhuhr', 'after_dhuhr', 'before_asr', 'after_asr', 'before_maghrib', 'after_maghrib', 'before_isha', 'after_isha');--> statement-breakpoint
CREATE TYPE "public"."block_type_enum" AS ENUM('focus', 'rest');--> statement-breakpoint
CREATE TABLE "block_settings" (
	"user_id" uuid NOT NULL,
	"block" "block_enum" NOT NULL,
	"type" "block_type_enum" NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "block_settings_user_id_block_pk" PRIMARY KEY("user_id","block")
);
--> statement-breakpoint
ALTER TABLE "block_settings" ADD CONSTRAINT "block_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;