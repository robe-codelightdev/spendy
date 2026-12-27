# Design

## Context

See `proposal.md` for motivation. Current state that shapes the approach:

- `drizzle.config.ts` points at `src/shared/infrastructure/db/schema.ts` and `migrations/`, uses PostgreSQL dialect, and sets `schemaFilter: ["public"]`.
- Supabase already provides `auth.users` with a `uuid` primary key; the `public` schema is currently empty.
- `.env` defines `DATABASE_URL` (transaction pooler, port 6543) for runtime and `DIRECT_URL` (direct/pooler session connection, port 5432) for migrations.
- Shared kernel `Money` stores safe integer cents; `YearMonth` supports years `1..9999` and months `1..12`. The schema checks mirror those bounds.
- No roles or admin UI exist; `currencies` is managed outside normal user writes.

## Goals / Non-Goals

**Goals:**
- One canonical Drizzle schema covering all six tables, enums, audit columns, constraints, and indexes.
- Consistent full audit metadata on all six tables, with nullable actors only on `currencies` to keep seed migrations independent from auth users.
- A reusable audit-columns helper that builds fresh column definitions per table.
- A server-side Drizzle client safe for Supabase's transaction pooler (`prepare: false`).
- A reviewed, applied initial migration and documentation aligned with the final schema.

**Non-Goals:**
- RLS policies, grants, and the `currencies` seed migration (Phase 0.5).
- Repository implementations, use cases, or feature-slice code.
- Adding roles or admin authorization.
- Testing database queries from unit tests (no database in the unit test suite).

## Decisions

1. **Model `auth.users` as an external FK target only.**
   - Declare `const authSchema = pgSchema("auth")` and a minimal `users` table with only `id: uuid("id").primaryKey()` inside `schema.ts`, solely as a reference target for FKs.
   - Keep `schemaFilter: ["public"]` in `drizzle.config.ts` so Drizzle-kit snapshots ignore the `auth` table and never generates DDL for it.
   - Alternative considered: reference only `profiles.id` or drop user FKs. Referencing `auth.users` directly preserves referential integrity and matches `auth.uid() = user_id` RLS without requiring a profile row before user-owned data.
   - Verification risk: because `schemaFilter` excludes `auth`, generated SQL must be inspected to confirm FKs still reference `"auth"."users"("id")`. If Drizzle-kit omits them, add explicit `foreignKey` constraints or append the FK statements manually in the migration before applying.

2. **Audit columns via a helper function, with nullable actors on `currencies`.**
   - `src/shared/infrastructure/db/audit-columns.ts` exports a function returning fresh `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`, and `deleted_by` builders so each table owns independent column instances.
   - The helper attaches FK references to `auth.users.id`; an option marks `created_by`/`updated_by` nullable for `currencies` only.
   - `created_at` and `updated_at` are `timestamptz`, default `now()`, not null. `deleted_at` is nullable `timestamptz`; `deleted_by` is a nullable FK to `auth.users.id`.
   - `updated_at` is maintained by the application on writes; no database trigger.
   - Alternatives considered: nullable actors on every table (weakens audit on user data) or a system sentinel auth user (unnecessary coupling). Nullable actors only on system-seeded `currencies` keeps seed migrations portable.

3. **Column types and defaults.**
   - IDs: `uuid` with `defaultRandom()` (`gen_random_uuid()`) for all tables except `profiles.id`, which reuses `auth.users.id` without a default.
   - Master data (currency/profile) uses hard-delete prevention via FKs, not cascades; business tables use soft delete only.
   - Enums: `profile_theme` with `light`/`dark` default `light`; `profile_locale` with `es`/`en` default `es`.
   - `currencies`: `code` text not null unique; `symbol` and `name` text not null; `decimal_digits` integer not null default 2 with check `0..6`; `is_active` removed.
   - `profiles`: `email` text not null (no extra unique constraint; Auth already enforces identity uniqueness), `full_name` and `avatar_url` nullable text, `timezone` text not null default `America/Montevideo`, `base_currency_id` not null FK to `currencies.id`.
   - Monetary columns use `bigint(..., { mode: "number" })`; `exchange_rate` uses `numeric("exchange_rate", { precision: 12, scale: 6, mode: "number" })`. `mode: "number"` matches `Money` safe-integer handling and keeps arithmetic in application code numeric.
   - Timestamps use `timestamp(..., { withTimezone: true })` storing UTC instants; `expense_occurred_at` is not null.
   - Foreign keys use default `NO ACTION` behavior: referenced history cannot be hard-deleted.

4. **Checks and indexes.**
   - Checks: `currencies.decimal_digits` 0–6; `categories.default_budget_cents >= 0`; `monthly_budgets` month 1–12, year 1–9999, `allocated_amount_cents >= 0`; `expenses` `budget_month` 1–12, `budget_year` 1–9999, `amount_cents > 0`, `exchange_rate > 0`, `base_amount_cents >= 0`.
   - Year bounds mirror `YearMonth` (`1..9999`) so any domain-valid period is accepted by the database (refines the earlier `>= 1900` suggestion).
   - No remaining-balance check, preserving overdrafts.
   - Indexes: `categories(user_id)`, `payment_methods(user_id)`, `monthly_budgets` unique `(user_id, category_id, year, month)` plus index `(user_id, year, month)`, `expenses` `(user_id, budget_year, budget_month)` and `(user_id, expense_occurred_at)`.
   - Unique budget period is enforced with a named unique index through Drizzle table extras.

5. **Drizzle client for the Supabase transaction pooler.**
   - `src/shared/infrastructure/db/client.ts` creates a `postgres` client with `prepare: false` from `DATABASE_URL`, wraps it with `drizzle(sql, { schema })`, and throws a clear error when `DATABASE_URL` is missing.
   - Cache the client on `globalThis` outside production to avoid opening a new pool on every Next.js dev hot reload.
   - The client is server-only infrastructure and must not be imported by client components or domain/application layers.

6. **Migration workflow.**
   - Generate with `pnpm db:generate` into `src/shared/infrastructure/db/migrations/`; apply with `pnpm db:migrate` using `DIRECT_URL`.
   - Before applying, inspect the generated SQL for: six `CREATE TABLE` statements, two enum types, FKs to `auth.users`, checks/indexes, and absence of `auth` schema DDL.
   - After applying, verify tables, enums, constraints, and indexes with read-only catalog queries against the database.

7. **Documentation alignment.**
   - Update `docs/database-schema.md` to list full audit columns on all six tables, remove `is_active` from `currencies`, and note nullable currency actors.
   - Update `docs/business-rules.md` to state that all six tables carry full audit metadata, active currencies are defined by `deleted_at IS NULL`, and user-owned/business rows require actors while system-seeded currencies may omit them.

## Risks / Trade-offs

- [Drizzle-kit may omit FKs to `auth.users` because `schemaFilter` excludes the `auth` schema] → Inspect generated SQL before applying; if missing, emit explicit foreign key constraints in the migration and keep the TypeScript reference for schema clarity.
- [Tables exist in `public` before RLS is applied in Phase 0.5] → Do not expose the app or grant client access yet; implement Phase 0.5 immediately next, before any feature work that reads/writes through Supabase client roles.
- [`bigint` values can exceed JavaScript safe integers] → `Money` rejects unsafe integers in domain/application code; database keeps full `bigint` range.
- [Imported `.env` values are not automatically loaded by every tool] → Run `drizzle-kit migrate` with `.env` loaded (CLI/dotenv behavior verified during implementation) and keep credentials out of commits.
- [Nullable currency actors weaken audit guarantees for seed rows] → Acceptable for system-managed catalog rows; user-owned tables and profiles keep `NOT NULL` actors.
- [No automatic down migration] → The initial migration targets an empty `public` schema; rollback before loading data is a manual drop of the created tables/enums.

## Migration Plan

1. Implement `audit-columns.ts`, `schema.ts`, and `client.ts`.
2. Run `pnpm db:generate` and inspect the generated SQL migration, adjusting constraints if Drizzle-kit omits `auth.users` references.
3. Apply with `pnpm db:migrate` using `DIRECT_URL`.
4. Verify tables, enums, constraints, indexes, and FKs through read-only database catalog queries.
5. Update documentation files and run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`.

Rollback: before any production data exists, drop the six public tables and two enum types; the `auth` schema is never modified by these migrations.
