import { pgTable, uuid, varchar, text, integer, jsonb, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";
import { project_categories } from "./project_categories";

// See INFORMATION ARCHITECTURE.md §2 (/work, /work/[id]).
export const CASE_STUDY_STATUS_ENUM = pgEnum("case_study_status", ["draft", "published"]);

export const case_studies = pgTable("case_studies", {
  id:          uuid("id").primaryKey().defaultRandom(),
  projectName: varchar("project_name", { length: 255 }).notNull(),
  clientName:  varchar("client_name", { length: 255 }),
  slug:        varchar("slug", { length: 255 }).notNull().unique(),

  summary: varchar("summary", { length: 320 }), // card blurb, /work grid — deliberately plain text, not rich text (doc §2)

  // The narrative — 3 separate TipTap/ProseMirror JSON documents, not one
  // free-text field, each rendered under a fixed template heading ("The
  // Challenge" / "The Build" / "The Outcome"). See
  // "CASE STUDIES INFORMATION ARCHITECTURE.md" §3. Replaces the old plain
  // `body` text column (migrated forward, not discarded — see the
  // 0009/0010 migrations) — do not resurrect a single free-text narrative
  // field.
  problemContent: jsonb("problem_content"),
  buildContent:   jsonb("build_content"),
  outcomeContent: jsonb("outcome_content"),

  coverImageUrl: text("cover_image_url"),

  // Optional link to Kvuli's build-pattern taxonomy — a case study links to
  // at most one category (a strict 1:1 FK, not a join table; see
  // "CATEGORIES INFORMATION ARCHITECTURE.md" §0). `onDelete: "set null"`:
  // deleting a category shouldn't cascade-delete the case studies that
  // reference it.
  categoryId: uuid("category_id").references(() => project_categories.id, { onDelete: "set null" }),

  status:      CASE_STUDY_STATUS_ENUM("status").notNull().default("draft"),
  sortOrder:   integer("sort_order").notNull().default(0),
  publishedAt: timestamp("published_at", { withTimezone: true }),

  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
