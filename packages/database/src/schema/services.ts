import { pgTable, uuid, varchar, text, integer, pgEnum, timestamp } from "drizzle-orm/pg-core";

// The Services Directory — a first-class content type, distinct from the
// older flat `service_tags` list (still used to label case studies; see
// service_tags.ts). See " SERVICES INFORMATION ARCHITECTURE.MD" §0/§1.
export const SERVICE_STATUS_ENUM = pgEnum("service_status", ["draft", "published"]);

export const services = pgTable("services", {
  id:   uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 150 }).notNull(),

  description: text("description"),
  icon:        text("icon"), // emoji or an ImageKit URL — see doc §2

  // Drives the <title> on /services/[slug] — see doc §3.
  seoTitle: varchar("seo_title", { length: 255 }),

  sortOrder: integer("sort_order").notNull().default(0),
  status:    SERVICE_STATUS_ENUM("status").notNull().default("draft"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
