import { pgTable, uuid, varchar, integer, timestamp } from "drizzle-orm/pg-core";

// Master list of service tags. Powers the /work filter bar and the
// per-case-study tag picker; managed via the "Manage tags" modal on /work.
// See INFORMATION ARCHITECTURE.md §2 (/work) and §4 (<ManageTagsModal>).
export const service_tags = pgTable("service_tags", {
  id:        uuid("id").primaryKey().defaultRandom(),
  name:      varchar("name", { length: 100 }).notNull().unique(),
  slug:      varchar("slug", { length: 120 }).notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
