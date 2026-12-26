import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgPolicy,
  pgRole,
  pgSchema,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { auditColumns } from "./audit-columns";

const authSchema = pgSchema("auth");
const authenticatedRole = pgRole("authenticated").existing();

// Kept module-private so drizzle-kit treats auth.users as an external FK target only.
const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const profileThemeEnum = pgEnum("profile_theme", ["light", "dark"]);
export const profileLocaleEnum = pgEnum("profile_locale", ["es", "en"]);

export const currencies = pgTable(
  "currencies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    symbol: text("symbol").notNull(),
    name: text("name").notNull(),
    decimalDigits: integer("decimal_digits").notNull().default(2),
    ...auditColumns(() => authUsers.id, { actorsNullable: true }),
  },
  (table) => [
    check(
      "currencies_decimal_digits_check",
      sql`${table.decimalDigits} between 0 and 6`,
    ),
    pgPolicy("currencies_select_authenticated", {
      for: "select",
      to: authenticatedRole,
      using: sql`true`,
    }),
  ],
).enableRLS();

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id),
    email: text("email").notNull(),
    fullName: text("full_name"),
    avatarUrl: text("avatar_url"),
    theme: profileThemeEnum("theme").notNull().default("light"),
    locale: profileLocaleEnum("locale").notNull().default("es"),
    timezone: text("timezone").notNull().default("America/Montevideo"),
    baseCurrencyId: uuid("base_currency_id")
      .notNull()
      .references(() => currencies.id),
    ...auditColumns(() => authUsers.id),
  },
  (table) => [
    pgPolicy("profiles_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.id} = (select auth.uid())`,
    }),
    pgPolicy("profiles_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.id} = (select auth.uid())`,
    }),
    pgPolicy("profiles_update_own", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.id} = (select auth.uid())`,
      withCheck: sql`${table.id} = (select auth.uid())`,
    }),
  ],
).enableRLS();

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id),
    name: text("name").notNull(),
    iconKey: text("icon_key").notNull(),
    color: text("color").notNull(),
    defaultBudgetCents: bigint("default_budget_cents", { mode: "number" })
      .notNull()
      .default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    ...auditColumns(() => authUsers.id),
  },
  (table) => [
    index("categories_user_id_idx").on(table.userId),
    check(
      "categories_default_budget_cents_check",
      sql`${table.defaultBudgetCents} >= 0`,
    ),
    pgPolicy("categories_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("categories_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("categories_update_own", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
  ],
).enableRLS();

export const paymentMethods = pgTable(
  "payment_methods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id),
    name: text("name").notNull(),
    iconKey: text("icon_key").notNull(),
    ...auditColumns(() => authUsers.id),
  },
  (table) => [
    index("payment_methods_user_id_idx").on(table.userId),
    pgPolicy("payment_methods_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("payment_methods_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("payment_methods_update_own", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
  ],
).enableRLS();

export const monthlyBudgets = pgTable(
  "monthly_budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    currencyId: uuid("currency_id")
      .notNull()
      .references(() => currencies.id),
    year: integer("year").notNull(),
    month: integer("month").notNull(),
    allocatedAmountCents: bigint("allocated_amount_cents", {
      mode: "number",
    }).notNull(),
    ...auditColumns(() => authUsers.id),
  },
  (table) => [
    uniqueIndex("monthly_budgets_user_category_period_unique").on(
      table.userId,
      table.categoryId,
      table.year,
      table.month,
    ),
    index("monthly_budgets_user_period_idx").on(
      table.userId,
      table.year,
      table.month,
    ),
    check(
      "monthly_budgets_month_check",
      sql`${table.month} between 1 and 12`,
    ),
    check(
      "monthly_budgets_year_check",
      sql`${table.year} between 1 and 9999`,
    ),
    check(
      "monthly_budgets_allocated_amount_cents_check",
      sql`${table.allocatedAmountCents} >= 0`,
    ),
    pgPolicy("monthly_budgets_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("monthly_budgets_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("monthly_budgets_update_own", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
  ],
).enableRLS();

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    paymentMethodId: uuid("payment_method_id")
      .notNull()
      .references(() => paymentMethods.id),
    currencyId: uuid("currency_id")
      .notNull()
      .references(() => currencies.id),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    exchangeRate: numeric("exchange_rate", {
      precision: 12,
      scale: 6,
      mode: "number",
    }).notNull(),
    baseCurrencyId: uuid("base_currency_id")
      .notNull()
      .references(() => currencies.id),
    baseAmountCents: bigint("base_amount_cents", {
      mode: "number",
    }).notNull(),
    description: text("description"),
    expenseOccurredAt: timestamp("expense_occurred_at", {
      withTimezone: true,
    }).notNull(),
    budgetYear: integer("budget_year").notNull(),
    budgetMonth: integer("budget_month").notNull(),
    ...auditColumns(() => authUsers.id),
  },
  (table) => [
    index("expenses_user_period_idx").on(
      table.userId,
      table.budgetYear,
      table.budgetMonth,
    ),
    index("expenses_user_occurred_at_idx").on(
      table.userId,
      table.expenseOccurredAt,
    ),
    check("expenses_amount_cents_check", sql`${table.amountCents} > 0`),
    check("expenses_exchange_rate_check", sql`${table.exchangeRate} > 0`),
    check(
      "expenses_base_amount_cents_check",
      sql`${table.baseAmountCents} >= 0`,
    ),
    check(
      "expenses_budget_month_check",
      sql`${table.budgetMonth} between 1 and 12`,
    ),
    check(
      "expenses_budget_year_check",
      sql`${table.budgetYear} between 1 and 9999`,
    ),
    pgPolicy("expenses_select_own", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("expenses_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
    pgPolicy("expenses_update_own", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.userId} = (select auth.uid())`,
      withCheck: sql`${table.userId} = (select auth.uid())`,
    }),
  ],
).enableRLS();
