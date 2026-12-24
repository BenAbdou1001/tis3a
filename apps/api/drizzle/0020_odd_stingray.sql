CREATE TABLE "dayparts" (
	"user_id" uuid NOT NULL,
	"local_date" date NOT NULL,
	"block" "block_enum" NOT NULL,
	"start_minute" integer NOT NULL,
	"parts" jsonb NOT NULL,
	"suggested_type" "block_type_enum" NOT NULL,
	"suggested_area_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dayparts_user_id_local_date_block_pk" PRIMARY KEY("user_id","local_date","block")
);
--> statement-breakpoint
ALTER TABLE "dayparts" ADD CONSTRAINT "dayparts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dayparts" ADD CONSTRAINT "dayparts_suggested_area_id_areas_id_fk" FOREIGN KEY ("suggested_area_id") REFERENCES "public"."areas"("id") ON DELETE set null ON UPDATE no action;