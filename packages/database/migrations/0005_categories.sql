CREATE TYPE "public"."category_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."category_component_group" AS ENUM('core', 'deliverable', 'stack');--> statement-breakpoint
CREATE TABLE "project_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"name" varchar(150) NOT NULL,
	"icon" text,
	"cover_image_url" text,
	"brief_source" text,
	"description" text,
	"complexity" varchar(100),
	"deliverable_tier" varchar(100),
	"billing_model" varchar(100),
	"is_cross_cutting" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "category_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "project_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "category_tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"label" varchar(100) NOT NULL,
	"color" varchar(32),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "category_components" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"group" "category_component_group" NOT NULL,
	"label" varchar(150) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "category_tags" ADD CONSTRAINT "category_tags_category_id_project_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."project_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_components" ADD CONSTRAINT "category_components_category_id_project_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."project_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_category_id_project_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."project_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Seed the 4 build-pattern archetypes — see
-- "CATEGORIES INFORMATION ARCHITECTURE.md" §0/§5 ("Seed the 4 categories
-- first ... every other category-dependent module assumes these 4 rows
-- already exist with stable slugs"). Left as drafts; publish from the admin
-- UI once the real copy/icon/complexity fields are filled in.
INSERT INTO "project_categories" ("slug", "name", "sort_order") VALUES
  ('marketplace-directory', 'Marketplace/Directory', 0),
  ('booking-transaction', 'Booking & Transaction', 1),
  ('builder-multi-tenant', 'Builder/Multi-Tenant', 2),
  ('ai-services', 'AI Services', 3)
ON CONFLICT ("slug") DO NOTHING;