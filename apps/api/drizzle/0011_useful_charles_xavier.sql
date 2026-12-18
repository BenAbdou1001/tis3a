ALTER TABLE "active_timers" ADD COLUMN "discarded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "active_timers" ADD COLUMN "restore_token" uuid;