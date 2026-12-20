CREATE TYPE "public"."share_format_enum" AS ENUM('story', 'post');--> statement-breakpoint
CREATE TYPE "public"."share_status_enum" AS ENUM('pending', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "share_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"close_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"format" "share_format_enum" NOT NULL,
	"status" "share_status_enum" DEFAULT 'pending' NOT NULL,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"png" "bytea",
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "share_images" ADD CONSTRAINT "share_images_close_id_daily_closes_id_fk" FOREIGN KEY ("close_id") REFERENCES "public"."daily_closes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_images" ADD CONSTRAINT "share_images_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "share_images_close_id_format_idx" ON "share_images" USING btree ("close_id","format");--> statement-breakpoint
CREATE INDEX "share_images_pending_idx" ON "share_images" USING btree ("created_at") WHERE "share_images"."status" = 'pending';