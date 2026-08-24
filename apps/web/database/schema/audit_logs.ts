import { 
  pgTable, uuid, varchar, text, integer, 
  pgEnum, date, timestamp, boolean, jsonb 
} from "drizzle-orm/pg-core";
import { agent_profiles } from "./agent_profiles";
import { users } from "./users";

export const audit_logs = pgTable("audit_logs", {
  id:           uuid("id").primaryKey().defaultRandom(),
  agentId:      uuid("agent_id").references(() => agent_profiles.id),
  userId:       uuid("user_id").references(() => users.id),  // null if agent-only

  action:       varchar("action", { length: 100 }).notNull(), // "INSERT","UPDATE","tool:send_email"
  tableName:    varchar("table_name", { length: 255 }),        // which table was touched
  recordId:     uuid("record_id"),                             // which row was touched
  previousValue: jsonb("previous_value"),                      // snapshot before change
  newValue:      jsonb("new_value"),                           // snapshot after change
  ipAddress:    varchar("ip_address", { length: 45 }),
  
  createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
});