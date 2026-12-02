import { pgTable, uuid, varchar, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { case_studies } from "./case_studies";
import { features } from "./features";

// A case study's feature checklist row — shared ownership between the
// Features Library module (this file) and the Work module's
// <FeatureListEditor>. See "FEATURES INFORMATION ARCHITECTURE.md" §1/§3.
//
// Either `featureId` (library-linked, filterable, participates in
// /work?feature=:slug and the match-score tool) or `customName`
// (project-only, unfilterable) should be set — enforced in
// CaseStudiesService, not as a DB constraint, since "custom fallback, not
// custom-first" (doc §3/§4) is a UX ordering rule, not a hard invariant.
export const case_study_features = pgTable("case_study_features", {
  id:          uuid("id").primaryKey().defaultRandom(),
  caseStudyId: uuid("case_study_id").notNull().references(() => case_studies.id, { onDelete: "cascade" }),

  // Nullable: a custom-name-only row (no library match yet) has none.
  // onDelete "set null" rather than cascade — deleting a library feature
  // shouldn't delete the case studies that reference it, just unlink them
  // (same reasoning as case_studies.categoryId).
  featureId: uuid("feature_id").references(() => features.id, { onDelete: "set null" }),

  customName:          varchar("custom_name", { length: 160 }), // set only when featureId is null
  descriptionOverride: text("description_override"),            // project-specific phrasing, overrides features.description

  // Doc §1/§3: caps at 3-4 selected per case study (soft cap, enforced in
  // the UI, not the schema) — drives the /work grid card teaser
  // independent of sortOrder, which orders the full detail-page list.
  isHeadline: boolean("is_headline").notNull().default(false),
  sortOrder:  integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
