CREATE TYPE "public"."client_type" AS ENUM('company', 'individual');--> statement-breakpoint
ALTER TABLE "clients" ALTER COLUMN "company_name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "client_type" "client_type" DEFAULT 'company' NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "display_name" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "contact_name" varchar(255);--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "contact_title" varchar(255);--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "contact_photo_url" text;