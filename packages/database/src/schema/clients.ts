import { pgTable, uuid, varchar, text, integer, boolean, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { verticals } from "./verticals";

// The client directory — replaces the old free-text `case_studies.client_name`
// (still in place; wiring case_studies.client_id to this table is a
// separate, later task — see "CLIENT INFORMATION ARCHITECTURE.md" §0/§7).
// This module owns `clients` fully; it only *touches* case_studies (via a
// future client_id FK) and verticals (read-only vertical_id dropdown) —
// doc §1.
//
// A client isn't always a company (doc §0's "A client isn't always a
// company"): `client_type` decides which fields apply. `display_name`/
// `avatar_url` are generic on purpose (a company name + logo, or a person's
// name + photo) — the admin form relabels them contextually, this column
// doesn't need two names for the two cases. `contact_*` only makes sense
// for a company (the point of contact Kvuli actually deals with); left
// nullable rather than split into a separate table, since it's exactly 3
// fields and only one client_type ever uses them.
export const CLIENT_TYPE_ENUM = pgEnum("client_type", ["company", "individual"]);

export const clients = pgTable("clients", {
  id:   uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),

  clientType:  CLIENT_TYPE_ENUM("client_type").notNull().default("company"),
  displayName: varchar("display_name", { length: 255 }).notNull(), // company name, or a person's full name
  avatarUrl:   text("avatar_url"),                                 // company logo, or a personal photo

  websiteUrl:  text("website_url"),
  description: text("description"),

  // Read-only dropdown sourced from the Verticals & Stack module (doc §1) —
  // this module never writes to `verticals` itself. `onDelete: "set null"`:
  // deleting a vertical shouldn't delete the clients linked to it.
  verticalId: uuid("vertical_id").references(() => verticals.id, { onDelete: "set null" }),

  // Point of contact ≠ testimonial author (doc §0) — this is "who did
  // Kvuli actually work with", not "who's quoted". Only applicable when
  // client_type = 'company'; the admin UI hides this section entirely for
  // an individual client rather than disabling it (doc §2).
  contactName:     varchar("contact_name", { length: 255 }),
  contactTitle:    varchar("contact_title", { length: 255 }),
  contactPhotoUrl: text("contact_photo_url"),

  // Doc §4/§5: the anonymization gate. Defaults to false — a client is
  // opt-in to public display, not opt-out, since the safer default for an
  // NDA'd client is to stay unnamed until an editor deliberately flips this.
  isPublic: boolean("is_public").notNull().default(false),

  sortOrder: integer("sort_order").notNull().default(0),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
