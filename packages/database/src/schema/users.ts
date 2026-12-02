import { 
  pgTable, uuid, varchar, text,
  pgEnum, timestamp, boolean, integer, date, AnyPgColumn
} from "drizzle-orm/pg-core";

// ── Enums ──────────────────────────────────────────────────────────────────
export const ROLE_ENUM = pgEnum("role", ["USER", "ADMIN", "SUPER_ADMIN"]);

// ── Users Table ────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  // Core identity
  id:        uuid("id").notNull().primaryKey().defaultRandom().unique(),
  firstName: varchar("first_name", { length: 255 }).notNull(),
  lastName:  varchar("last_name",  { length: 255 }),
  email:     text("email").notNull().unique(),
  password:  text("password").notNull(),

  // Professional info
  jobTitle:  varchar("job_title", { length: 255 }),

  // Access control
  role:         ROLE_ENUM("role").notNull().default("USER"),
  isActive:     boolean("is_active").notNull().default(true),
  isMfaEnabled: boolean("is_mfa_enabled").notNull().default(false),
  mfaSecret:    text("mfa_secret"),

  // Session / security
  lastLoginAt:       timestamp("last_login_at",       { withTimezone: true }),
  lastLoginIp:       varchar("last_login_ip",         { length: 45 }),
  failedLoginCount:  integer("failed_login_count").notNull().default(0),
  lockedUntil:       timestamp("locked_until",        { withTimezone: true }),
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }),

  // AI agent — identity only (profile lives in agent_profiles)
  isAgent:      boolean("is_agent").notNull().default(false),
  agentOwnerId: uuid("agent_owner_id").references((): AnyPgColumn => users.id, {
                  onDelete: "set null"  // if owner deleted, agent becomes ownerless vs cascade
                }),

  // Audit
  lastActivityDate: date("last_activity_date").defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});