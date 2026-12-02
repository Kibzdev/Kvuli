import { pgTable, uuid, varchar, boolean, pgEnum, integer, timestamp } from "drizzle-orm/pg-core";

// The 7 layers grouping the Tech Stack tab on /verticals-stack — see
// "VERTICALS AND STACKS.md" §2 (<StackChipEditor>).
export const TECH_STACK_LAYER_ENUM = pgEnum("tech_stack_layer", [
  "frontend", "backend", "data", "realtime_payments", "maps_storage", "deploy", "ai",
]);

export const tech_stack_items = pgTable("tech_stack_items", {
  id:      uuid("id").primaryKey().defaultRandom(),
  name:    varchar("name", { length: 100 }).notNull().unique(),
  slug:    varchar("slug", { length: 120 }).notNull().unique(),
  layer:   TECH_STACK_LAYER_ENUM("layer").notNull(),
  isAddon: boolean("is_addon").notNull().default(false),

  // Drives generateMetadata on /work?tech=:slug — see
  // INFORMATION ARCHITECTURE.md §2 ("SEO note on /work?tech=:slug").
  seoTitle: varchar("seo_title", { length: 255 }),

  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
