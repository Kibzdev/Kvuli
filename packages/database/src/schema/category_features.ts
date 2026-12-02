import { pgTable, uuid, pgEnum, timestamp, unique } from "drizzle-orm/pg-core";
import { project_categories } from "./project_categories";
import { features } from "./features";

// The comparison-grid cell: one row per (category, feature) pair — 4 per
// feature, one per project_categories row. See
// "FEATURES INFORMATION ARCHITECTURE.md" §0/§1/§2 (<MatrixGrid>,
// <MatrixCellSelect>).
//
// Has its own uuid `id` (not a composite PK on categoryId+featureId) so
// PATCH /api/admin/matrix/:id can address one cell directly, per doc §2/§6
// — the unique constraint below still guarantees at most one cell per
// (category, feature) pair.
export const CATEGORY_FEATURE_VALUE_ENUM = pgEnum("category_feature_value", [
  "core",
  "optional",
  "na",
]);

export const category_features = pgTable(
  "category_features",
  {
    id:         uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id").notNull().references(() => project_categories.id, { onDelete: "cascade" }),
    featureId:  uuid("feature_id").notNull().references(() => features.id, { onDelete: "cascade" }),

    value: CATEGORY_FEATURE_VALUE_ENUM("value").notNull().default("na"),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [unique().on(table.categoryId, table.featureId)],
);
