import { 
  pgTable, uuid, varchar, text, integer, 
  pgEnum, date, timestamp, boolean, jsonb 
} from "drizzle-orm/pg-core";
import { users } from "./users";


export const AGENT_STATUS_ENUM = pgEnum("agent_status", [
  "ACTIVE", "IDLE", "SUSPENDED", "REVOKED"
]);

export const agent_profiles = pgTable("agent_profiles", {
  id:          uuid("id").primaryKey().defaultRandom(),
  userId:      uuid("user_id").notNull().references(() => users.id, { 
                 onDelete: "cascade" 
               }),

  // WebMCP / OAuth
  mcpClientId:  varchar("mcp_client_id", { length: 255 }).notNull().unique(),
  mcpScopes:    jsonb("mcp_scopes").notNull().default([]),
  apiKeyHash:   text("api_key_hash").notNull(),
  agentStatus:  AGENT_STATUS_ENUM("agent_status").notNull().default("IDLE"),

  // Metadata
  agentDescription:  text("agent_description"),
  agentCapabilities: jsonb("agent_capabilities").default([]),
  rateLimitTier:     integer("rate_limit_tier").notNull().default(1),

  // Audit
  apiKeyLastUsedAt: timestamp("api_key_last_used_at", { withTimezone: true }),
  createdAt:        timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt:        timestamp("updated_at", { withTimezone: true }).defaultNow(),
});