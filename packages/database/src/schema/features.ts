import { pgTable, uuid, varchar, text, integer, timestamp } from "drizzle-orm/pg-core";

// The canonical feature library — the one entity in the system explicitly
// designed to grow without a schema change. See
// "FEATURES INFORMATION ARCHITECTURE.md" §0/§1. `group` is free text on
// purpose ("groups aren't a separate table, just a free-text field grouped
// client-side", doc §2) — do not turn this into an enum or a join.
export const features = pgTable("features", {
  id:   uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),

  group:       varchar("group", { length: 100 }),
  description: text("description"),

  // Doc §1: included for parity with services/tech_stack_items —
  // `/work?feature=:slug` is a genuine SEO landing page, not an internal
  // filter. Nullable at the schema level (a feature can exist in the
  // library before it's ever used), but treated as required before the
  // feature is attached to any *published* case study — enforced in
  // CaseStudiesService, not here (see case-studies.service.ts).
  seoTitle: varchar("seo_title", { length: 255 }),

  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
