ALTER TABLE "case_studies" ADD COLUMN "problem_content" jsonb;--> statement-breakpoint
ALTER TABLE "case_studies" ADD COLUMN "build_content" jsonb;--> statement-breakpoint
ALTER TABLE "case_studies" ADD COLUMN "outcome_content" jsonb;--> statement-breakpoint
-- Backfill: the old free-text `body` column is being replaced by the 3
-- structured fields above (see "CASE STUDIES INFORMATION ARCHITECTURE.md"
-- §3) — this preserves any existing body text rather than silently
-- discarding it, by wrapping it as a single-paragraph TipTap/ProseMirror
-- JSON document in problem_content (the closest of the 3 sections to what a
-- short, unstructured note like this usually is). `body` itself is dropped
-- in the next migration, once this has run.
UPDATE "case_studies"
SET "problem_content" = jsonb_build_object(
  'type', 'doc',
  'content', jsonb_build_array(
    jsonb_build_object(
      'type', 'paragraph',
      'content', jsonb_build_array(
        jsonb_build_object('type', 'text', 'text', "body")
      )
    )
  )
)
WHERE "body" IS NOT NULL AND "body" != '';