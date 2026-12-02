import { pgTable, uuid, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { project_categories } from "./project_categories";

// Tags scoped to a single category (e.g. badges like "Stripe Connect",
// "Multi-vendor") — an owned child list, not a reusable catalogue, same
// shape as case_study_features. See
// "CATEGORIES INFORMATION ARCHITECTURE.md" §1/§2 (<TagEditor>,
// drag-to-reorder).
export const category_tags = pgTable("category_tags", {
  id:         uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id").notNull().references(() => project_categories.id, { onDelete: "cascade" }),

  label: varchar("label", { length: 100 }).notNull(),
  color: varchar("color", { length: 32 }), // doc doesn't specify a format — free text (hex code or design-token name)

  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
