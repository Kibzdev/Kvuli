CREATE TABLE "verticals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"icon" text,
	"name" varchar(150) NOT NULL,
	"examples" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "tech_stack_items" ALTER COLUMN "layer" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."tech_stack_layer";--> statement-breakpoint
CREATE TYPE "public"."tech_stack_layer" AS ENUM('frontend', 'backend', 'data', 'realtime_payments', 'maps_storage', 'deploy', 'ai');--> statement-breakpoint
ALTER TABLE "tech_stack_items" ALTER COLUMN "layer" SET DATA TYPE "public"."tech_stack_layer" USING "layer"::"public"."tech_stack_layer";