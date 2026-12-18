ALTER TABLE "active_timers" ADD COLUMN "pause_token_hash" text;--> statement-breakpoint
ALTER TABLE "active_timers" ADD COLUMN "stop_token_hash" text;--> statement-breakpoint
ALTER TABLE "active_timers" ADD COLUMN "action_tokens_expire_at" timestamp with time zone;