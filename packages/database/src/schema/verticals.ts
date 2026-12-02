import { pgTable, uuid, varchar, text, timestamp } from "drizzle-orm/pg-core";

// The 8 industry cards shown on the public site as a trust signal — see
// "VERTICALS AND STACKS.md" §1/§2. No status/draft field: unlike
// project_categories or case_studies, a saved vertical is always live —
// there's no publish step here.
export const verticals = pgTable("verticals", {
  id: uuid("id").primaryKey().defaultRandom(),

  icon: text("icon"), // emoji or an ImageKit URL, same convention as services.icon
  name: varchar("name", { length: 150 }).notNull(),

  // Free text, e.g. "hotels, villas, tour operators" — never filtered or
  // linked against, so no structured array/join table (see doc §4 contrast
  // with tech_stack_items.slug).
  examples: text("examples"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
