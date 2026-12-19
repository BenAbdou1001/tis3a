CREATE TYPE "public"."close_mode_enum" AS ENUM('quiet', 'share');--> statement-breakpoint
CREATE TABLE "daily_closes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"local_date" date NOT NULL,
	"mode" "close_mode_enum" NOT NULL,
	"note" text,
	"closed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locks_at" timestamp with time zone NOT NULL,
	"undone_at" timestamp with time zone,
	CONSTRAINT "daily_closes_note_length" CHECK (char_length("daily_closes"."note") <= 280)
);
--> statement-breakpoint
ALTER TABLE "daily_closes" ADD CONSTRAINT "daily_closes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_closes_user_id_local_date_open_idx" ON "daily_closes" USING btree ("user_id","local_date") WHERE "daily_closes"."undone_at" is null;