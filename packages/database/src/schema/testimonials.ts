import { pgTable, uuid, varchar, text, integer, boolean, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { clients } from "./clients";
import { case_studies } from "./case_studies";

// See "TESTIMONIAL INFORMATION ARCHITECTURE.md". A testimonial is never
// standalone — it's always a statement about a client relationship,
// sometimes anchored to one specific project (doc's opening line, §0).
export const TESTIMONIAL_STATUS_ENUM = pgEnum("testimonial_status", ["draft", "published"]);

export const testimonials = pgTable("testimonials", {
  id: uuid("id").primaryKey().defaultRandom(),

  // Required — "there's no such thing as a testimonial that isn't about
  // someone" (doc §0). `onDelete: "cascade"`: a testimonial can't outlive
  // the client it's about, unlike case_study_id below.
  clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),

  // Optional — some testimonials are about one specific project, others
  // about the relationship in general (doc §0). `onDelete: "set null"`:
  // deleting the case study shouldn't delete the testimonial, just detach
  // it back to a general-relationship quote.
  caseStudyId: uuid("case_study_id").references(() => case_studies.id, { onDelete: "set null" }),

  // Who's actually quoted here — independent of clients.contact_* ("who
  // Kvuli actually worked with"), doc §1. Copied defaults at
  // creation time, not a live reference — editing the client's contact
  // info later never retroactively changes an existing testimonial.
  authorName:     varchar("author_name", { length: 255 }).notNull(),
  authorTitle:    varchar("author_title", { length: 255 }),
  authorPhotoUrl: text("author_photo_url"),

  // Plain text, deliberately not the TipTap/JSON rich-text pipeline used
  // elsewhere (case_studies.problem_content, blog_posts.body) — doc §3:
  // headings/bullet lists in a client pull-quote "would look manufactured
  // and undermine its credibility as a real statement."
  quoteContent: text("quote_content"),

  videoUrl:         text("video_url"),
  videoThumbnailUrl: text("video_thumbnail_url"),

  // Doc §5: required before publish only when the linked client is
  // non-public — enforced in TestimonialsService, not a DB constraint.
  anonymizedByline: text("anonymized_byline"),

  rating: integer("rating"), // optional, 1–5 — range enforced by the DTO, not a DB CHECK

  isFeatured: boolean("is_featured").notNull().default(false), // Home carousel (doc §6)
  sortOrder:  integer("sort_order").notNull().default(0),
  status:     TESTIMONIAL_STATUS_ENUM("status").notNull().default("draft"),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
