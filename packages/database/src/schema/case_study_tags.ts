import { pgTable, uuid, primaryKey, timestamp } from "drizzle-orm/pg-core";
import { case_studies } from "./case_studies";
import { service_tags } from "./service_tags";

// Join table: which service_tags a case study carries. See
// INFORMATION ARCHITECTURE.md §2 (/work/[id], <ServiceTagPicker>,
// POST/DELETE /api/admin/case-study-tags).
export const case_study_tags = pgTable(
  "case_study_tags",
  {
    caseStudyId:  uuid("case_study_id").notNull().references(() => case_studies.id, { onDelete: "cascade" }),
    serviceTagId: uuid("service_tag_id").notNull().references(() => service_tags.id, { onDelete: "cascade" }),
    createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.caseStudyId, table.serviceTagId] })]
);
