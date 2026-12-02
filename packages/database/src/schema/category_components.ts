import { pgTable, uuid, varchar, integer, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { project_categories } from "./project_categories";

// The 3 component-group tabs on a category's edit page — core components /
// Kvuli deliverables / tech stack defaults. See
// "CATEGORIES INFORMATION ARCHITECTURE.md" §1/§2 (<ComponentGroupEditor>).
export const CATEGORY_COMPONENT_GROUP_ENUM = pgEnum("category_component_group", [
  "core",
  "deliverable",
  "stack",
]);

export const category_components = pgTable("category_components", {
  id:         uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id").notNull().references(() => project_categories.id, { onDelete: "cascade" }),

  group: CATEGORY_COMPONENT_GROUP_ENUM("group").notNull(),
  label: varchar("label", { length: 150 }).notNull(),

  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
