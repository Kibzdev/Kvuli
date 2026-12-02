CREATE TYPE "public"."tech_stack_layer" AS ENUM('frontend', 'backend', 'database', 'infrastructure', 'ai_ml', 'third_party');--> statement-breakpoint
CREATE TYPE "public"."case_study_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "service_tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "service_tags_name_unique" UNIQUE("name"),
	CONSTRAINT "service_tags_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "tech_stack_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"layer" "tech_stack_layer" NOT NULL,
	"is_addon" boolean DEFAULT false NOT NULL,
	"seo_title" varchar(255),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "tech_stack_items_name_unique" UNIQUE("name"),
	CONSTRAINT "tech_stack_items_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "case_studies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_name" varchar(255) NOT NULL,
	"client_name" varchar(255),
	"slug" varchar(255) NOT NULL,
	"summary" varchar(160),
	"body" text,
	"cover_image_url" text,
	"category_id" uuid,
	"status" "case_study_status" DEFAULT 'draft' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"published_at" timestamp with time zone,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "case_studies_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "case_study_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_study_id" uuid NOT NULL,
	"url" text NOT NULL,
	"alt_text" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "case_study_features" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_study_id" uuid NOT NULL,
	"name" varchar(160) NOT NULL,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "case_study_tags" (
	"case_study_id" uuid NOT NULL,
	"service_tag_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "case_study_tags_case_study_id_service_tag_id_pk" PRIMARY KEY("case_study_id","service_tag_id")
);
--> statement-breakpoint
CREATE TABLE "case_study_technologies" (
	"case_study_id" uuid NOT NULL,
	"tech_stack_item_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "case_study_technologies_case_study_id_tech_stack_item_id_pk" PRIMARY KEY("case_study_id","tech_stack_item_id")
);
--> statement-breakpoint
ALTER TABLE "case_studies" ADD CONSTRAINT "case_studies_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_images" ADD CONSTRAINT "case_study_images_case_study_id_case_studies_id_fk" FOREIGN KEY ("case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_features" ADD CONSTRAINT "case_study_features_case_study_id_case_studies_id_fk" FOREIGN KEY ("case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_tags" ADD CONSTRAINT "case_study_tags_case_study_id_case_studies_id_fk" FOREIGN KEY ("case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_tags" ADD CONSTRAINT "case_study_tags_service_tag_id_service_tags_id_fk" FOREIGN KEY ("service_tag_id") REFERENCES "public"."service_tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_technologies" ADD CONSTRAINT "case_study_technologies_case_study_id_case_studies_id_fk" FOREIGN KEY ("case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_technologies" ADD CONSTRAINT "case_study_technologies_tech_stack_item_id_tech_stack_items_id_fk" FOREIGN KEY ("tech_stack_item_id") REFERENCES "public"."tech_stack_items"("id") ON DELETE cascade ON UPDATE no action;