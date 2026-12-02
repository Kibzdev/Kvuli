import { pgTable, uuid, varchar, text, integer, boolean, pgEnum, timestamp } from "drizzle-orm/pg-core";

// The 4 build-pattern archetypes Kvuli sells against — Marketplace/Directory,
// Booking & Transaction, Builder/Multi-Tenant, AI Services. See
// "CATEGORIES INFORMATION ARCHITECTURE.md" §0/§1. Always exactly 4 rows
// (A/B/C/D); this module edits them, it does not add/delete rows in normal
// operation (doc §1) — the API still supports it, since a 5th archetype is a
// deliberate content decision, not something to block in code.
export const CATEGORY_STATUS_ENUM = pgEnum("category_status", ["draft", "published"]);

// The doc (§1) names `complexity`, `deliverable_tier`, and `billing_model` as
// fields but — unlike tech_stack_items.layer — never enumerates their value
// sets (the html companion doc that presumably does isn't in this repo).
// Left as free text rather than guessing a taxonomy; tighten to a pgEnum
// once the real values are confirmed.
export const project_categories = pgTable("project_categories", {
  id:   uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 150 }).notNull(),

  icon:          text("icon"), // emoji or an ImageKit URL, same convention as services.icon
  coverImageUrl: text("cover_image_url"),

  briefSource: text("brief_source"), // provenance note — which real client brief(s) this archetype was elicited from (doc §0)
  description: text("description"),

  complexity:      varchar("complexity", { length: 100 }),
  deliverableTier: varchar("deliverable_tier", { length: 100 }),
  billingModel:    varchar("billing_model", { length: 100 }),

  // Flags a category that cuts across the others rather than being a
  // standalone pitch — doc §1 lists the field but doesn't define its
  // semantics further than the name.
  isCrossCutting: boolean("is_cross_cutting").notNull().default(false),

  sortOrder: integer("sort_order").notNull().default(0),
  status:    CATEGORY_STATUS_ENUM("status").notNull().default("draft"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
