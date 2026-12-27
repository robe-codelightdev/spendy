import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { timestamp, uuid } from "drizzle-orm/pg-core";

type AuditColumnsOptions = {
  actorsNullable?: boolean;
};

export function auditColumns(
  authUserId: () => AnyPgColumn,
  options: AuditColumnsOptions = {},
) {
  const createdBy = uuid("created_by").references(authUserId);
  const updatedBy = uuid("updated_by").references(authUserId);

  return {
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdBy: options.actorsNullable ? createdBy : createdBy.notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedBy: options.actorsNullable ? updatedBy : updatedBy.notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: uuid("deleted_by").references(authUserId),
  };
}
