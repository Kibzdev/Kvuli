import { pgTable, uuid, primaryKey, timestamp } from "drizzle-orm/pg-core";
import { services } from "./services";
import { tech_stack_items } from "./tech_stack_items";

// Join table: which tech_stack_items typically deliver a service — the
// same list used on /verticals-stack and /work/[id]. Genuine M:N — never
// add a text/array tech field on `services` directly (would desync from
// tech_stack_items). See " SERVICES INFORMATION ARCHITECTURE.MD" §1.
export const service_technologies = pgTable(
  "service_technologies",
  {
    serviceId:       uuid("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
    techStackItemId: uuid("tech_stack_item_id").notNull().references(() => tech_stack_items.id, { onDelete: "cascade" }),
    createdAt:       timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.serviceId, table.techStackItemId] })]
);
