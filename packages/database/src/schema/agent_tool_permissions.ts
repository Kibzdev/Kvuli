import { 
  pgTable, uuid, varchar, text, integer, 
  pgEnum, date, timestamp, boolean, jsonb 
} from "drizzle-orm/pg-core";
import { agent_profiles } from "./agent_profiles";



export const PERMISSION_LEVEL_ENUM = pgEnum("permission_level", [
  "READ", "WRITE", "EXECUTE", "ADMIN"
]);

export const agent_tool_permissions = pgTable("agent_tool_permissions", {
  id:           uuid("id").primaryKey().defaultRandom(),
  agentId:      uuid("agent_id").notNull().references(() => agent_profiles.id, { 
                  onDelete: "cascade" 
                }),

  toolName:     varchar("tool_name", { length: 255 }).notNull(), // e.g. "send_email"
  permissionLevel: PERMISSION_LEVEL_ENUM("permission_level").notNull(),
  isAllowed:    boolean("is_allowed").notNull().default(false),
  expiresAt:    timestamp("expires_at", { withTimezone: true }), // temporary grants

  createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
});