import { pgTable, uuid, primaryKey, timestamp } from "drizzle-orm/pg-core";
import { case_studies } from "./case_studies";
import { tech_stack_items } from "./tech_stack_items";

// Join table: which tech_stack_items a case study used — the same list
// used on /verticals-stack. See INFORMATION ARCHITECTURE.md §2 (/work/[id],
// <TechStackPicker>, POST/DELETE /api/admin/case-study-technologies).
export const case_study_technologies = pgTable(
  "case_study_technologies",
  {
    caseStudyId:     uuid("case_study_id").notNull().references(() => case_studies.id, { onDelete: "cascade" }),
    techStackItemId: uuid("tech_stack_item_id").notNull().references(() => tech_stack_items.id, { onDelete: "cascade" }),
    createdAt:       timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.caseStudyId, table.techStackItemId] })]
);
