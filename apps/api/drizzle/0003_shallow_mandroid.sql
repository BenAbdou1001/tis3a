CREATE TABLE "geocode_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"query_key" text NOT NULL,
	"locale" text NOT NULL,
	"results" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "geocode_cache_kind_query_key_locale_key" UNIQUE("kind","query_key","locale"),
	CONSTRAINT "geocode_cache_kind_check" CHECK ("geocode_cache"."kind" in ('search', 'reverse'))
);
