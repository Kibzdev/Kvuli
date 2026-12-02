import { pgTable, uuid, text, integer, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { case_studies } from "./case_studies";

// Mockup gallery — see INFORMATION ARCHITECTURE.md §2 (/work/[id],
// <MockupGallery>). `url` is an ImageKit CDN URL; uploads themselves go
// straight to ImageKit from the client, this table only stores the result.
// Despite the table name, a row can be a short video clip too — `mediaType`
// says which; the client picks <img> vs <video> off it.
export const CASE_STUDY_MEDIA_TYPE_ENUM = pgEnum("case_study_media_type", ["image", "video"]);

export const case_study_images = pgTable("case_study_images", {
  id:          uuid("id").primaryKey().defaultRandom(),
  caseStudyId: uuid("case_study_id").notNull().references(() => case_studies.id, { onDelete: "cascade" }),

  url:       text("url").notNull(),
  mediaType: CASE_STUDY_MEDIA_TYPE_ENUM("media_type").notNull().default("image"),
  altText:   text("alt_text"),
  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});
