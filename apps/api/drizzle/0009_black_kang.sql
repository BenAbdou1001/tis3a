CREATE TYPE "public"."plan_status_enum" AS ENUM('active', 'wrapped');--> statement-breakpoint
CREATE TYPE "public"."schedule_mode_enum" AS ENUM('arrange', 'own');--> statement-breakpoint
CREATE TABLE "plan_goal_tasks" (
	"plan_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "plan_goal_tasks_plan_id_task_id_pk" PRIMARY KEY("plan_id","task_id")
);
--> statement-breakpoint
CREATE TABLE "plan_points" (
	"plan_id" uuid NOT NULL,
	"area_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"points" smallint NOT NULL,
	CONSTRAINT "plan_points_plan_id_area_id_pk" PRIMARY KEY("plan_id","area_id"),
	CONSTRAINT "plan_points_points_range" CHECK ("plan_points"."points" between 0 and 9)
);
--> statement-breakpoint
CREATE TABLE "plan_rebalances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"effective_date" date NOT NULL,
	"applied_at" timestamp with time zone NOT NULL,
	"before" jsonb NOT NULL,
	"after" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weekly_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_start" date NOT NULL,
	"goal_text" text NOT NULL,
	"schedule_mode" "schedule_mode_enum" NOT NULL,
	"status" "plan_status_enum" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weekly_plans_goal_text_length" CHECK (char_length("weekly_plans"."goal_text") between 10 and 200)
);
--> statement-breakpoint
ALTER TABLE "plan_goal_tasks" ADD CONSTRAINT "plan_goal_tasks_plan_id_weekly_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."weekly_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_goal_tasks" ADD CONSTRAINT "plan_goal_tasks_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_goal_tasks" ADD CONSTRAINT "plan_goal_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_points" ADD CONSTRAINT "plan_points_plan_id_weekly_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."weekly_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_points" ADD CONSTRAINT "plan_points_area_id_areas_id_fk" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_points" ADD CONSTRAINT "plan_points_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_rebalances" ADD CONSTRAINT "plan_rebalances_plan_id_weekly_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."weekly_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_rebalances" ADD CONSTRAINT "plan_rebalances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_plans" ADD CONSTRAINT "weekly_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plan_rebalances_plan_id_applied_at_idx" ON "plan_rebalances" USING btree ("plan_id","applied_at");--> statement-breakpoint
CREATE UNIQUE INDEX "weekly_plans_user_id_week_start_idx" ON "weekly_plans" USING btree ("user_id","week_start");