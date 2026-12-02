import { pgTable, uuid, primaryKey, timestamp } from "drizzle-orm/pg-core";
import { case_studies } from "./case_studies";
import { services } from "./services";

// Join table: which Services Directory entries a case study proves. This is
// the relation between the case-studies module and the services module —
// a case study can link to several services (and separately, several
// technologies via case_study_technologies, and one project_category). Not
// to be confused with case_study_tags → service_tags, the older flat tag
// list, which this module doesn't touch or replace.
// See " SERVICES INFORMATION ARCHITECTURE.MD" §0/§1: "attachment happens
// from the Work module (/work/[id]'s <ServiceTagPicker>), not from the
// Services module" — this table is owned here, but only ever written to
// from the case-studies API (see apps/api case-studies module).
export const case_study_services = pgTable(
  "case_study_services",
  {
    caseStudyId: uuid("case_study_id").notNull().references(() => case_studies.id, { onDelete: "cascade" }),
    serviceId:   uuid("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
    createdAt:   timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.caseStudyId, table.serviceId] })]
);
