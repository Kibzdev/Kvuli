CREATE TYPE "public"."service_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(120) NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"icon" text,
	"seo_title" varchar(255),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" "service_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "services_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "service_technologies" (
	"service_id" uuid NOT NULL,
	"tech_stack_item_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "service_technologies_service_id_tech_stack_item_id_pk" PRIMARY KEY("service_id","tech_stack_item_id")
);
--> statement-breakpoint
CREATE TABLE "case_study_services" (
	"case_study_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "case_study_services_case_study_id_service_id_pk" PRIMARY KEY("case_study_id","service_id")
);
--> statement-breakpoint
ALTER TABLE "service_technologies" ADD CONSTRAINT "service_technologies_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_technologies" ADD CONSTRAINT "service_technologies_tech_stack_item_id_tech_stack_items_id_fk" FOREIGN KEY ("tech_stack_item_id") REFERENCES "public"."tech_stack_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_services" ADD CONSTRAINT "case_study_services_case_study_id_case_studies_id_fk" FOREIGN KEY ("case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_study_services" ADD CONSTRAINT "case_study_services_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;