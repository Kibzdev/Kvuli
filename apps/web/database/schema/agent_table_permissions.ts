import { 
  pgTable, uuid, varchar, text, integer, 
  pgEnum, date, timestamp, boolean, jsonb 
} from "drizzle-orm/pg-core";
import { agent_profiles } from "./agent_profiles";





export const agent_table_permissions = pgTable("agent_table_permissions", {
  id:           uuid("id").primaryKey().defaultRandom(),
  agentId:      uuid("agent_id").notNull().references(() => agent_profiles.id, {
                  onDelete: "cascade"
                }),

  tableName:    varchar("table_name", { length: 255 }).notNull(), // e.g. "orders"
  canRead:      boolean("can_read").notNull().default(false),
  canWrite:     boolean("can_write").notNull().default(false),
  canDelete:    boolean("can_delete").notNull().default(false),
  columnFilter: jsonb("column_filter"),  // restrict to specific columns only
                                         // e.g. ["id", "status"] — hides PII

  createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
});