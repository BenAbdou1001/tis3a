ALTER TABLE "share_images" ALTER COLUMN "close_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "share_images" ADD COLUMN "week_start" date;--> statement-breakpoint
ALTER TABLE "share_images" ADD COLUMN "week_end" date;--> statement-breakpoint
ALTER TABLE "share_images" ADD CONSTRAINT "share_images_subject_check" CHECK (num_nonnulls("share_images"."close_id", "share_images"."week_start") = 1 and ("share_images"."week_start" is null) = ("share_images"."week_end" is null));