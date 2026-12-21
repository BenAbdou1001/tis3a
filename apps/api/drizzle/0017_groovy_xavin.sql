ALTER TABLE "user_settings" ADD COLUMN "week_start_dow_next" smallint;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "week_start_next_from" date;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_week_start_dow_next" CHECK ("user_settings"."week_start_dow_next" between 0 and 6);--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_week_start_next" CHECK (("user_settings"."week_start_dow_next" is null) = ("user_settings"."week_start_next_from" is null));