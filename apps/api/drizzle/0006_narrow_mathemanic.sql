CREATE TYPE "public"."delivery_status_enum" AS ENUM('scheduled', 'sent', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."prayer_enum" AS ENUM('fajr', 'dhuhr', 'asr', 'maghrib', 'isha');--> statement-breakpoint
CREATE TABLE "reminder_deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"local_date" date NOT NULL,
	"prayer" "prayer_enum" NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"status" "delivery_status_enum" DEFAULT 'scheduled' NOT NULL,
	"sent_at" timestamp with time zone,
	"channel" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reminder_deliveries_user_date_prayer_unique" UNIQUE("user_id","local_date","prayer")
);
--> statement-breakpoint
ALTER TABLE "reminder_deliveries" ADD CONSTRAINT "reminder_deliveries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reminder_deliveries_status_due_at_idx" ON "reminder_deliveries" USING btree ("status","due_at");