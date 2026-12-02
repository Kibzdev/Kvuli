ALTER TABLE "case_study_features" ADD COLUMN "feature_id" uuid;--> statement-breakpoint
ALTER TABLE "case_study_features" ADD COLUMN "custom_name" varchar(160);--> statement-breakpoint
ALTER TABLE "case_study_features" ADD COLUMN "description_override" text;--> statement-breakpoint
ALTER TABLE "case_study_features" ADD COLUMN "is_headline" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "case_study_features" ADD CONSTRAINT "case_study_features_feature_id_features_id_fk" FOREIGN KEY ("feature_id") REFERENCES "public"."features"("id") ON DELETE set null ON UPDATE no action;