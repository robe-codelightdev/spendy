# Proposal

## Why

Feature slices need a canonical, migration-managed relational model for user profiles, catalogs, monthly budgets, and expenses before RLS, seeding, and feature implementation can start. Establishing the schema now locks in the financial invariants (integer-cent amounts, immutable exchange-rate snapshots, soft-delete auditability) and connects records to Supabase Auth without owning the `auth` schema.

## What Changes

- Add the canonical Drizzle schema for `currencies`, `profiles`, `categories`, `payment_methods`, `monthly_budgets`, and `expenses`, including `profile_theme` and `profile_locale` PostgreSQL enums.
- Model `auth.users` as an external FK target only; public migrations reference it without creating or altering the `auth` schema.
- Apply full audit columns to all six tables: `created_by`/`updated_by` are required on user-owned tables and nullable on system-seeded `currencies`; `deleted_by` and `deleted_at` are nullable; active currencies are defined by `deleted_at IS NULL`, removing `is_active`.
- Enforce data integrity with foreign keys (no cascades), unique budget period per user/category, money and exchange-rate checks, calendar month/year checks, and indexes for period and date queries.
- Add a server-side Drizzle client using the `postgres` driver with `prepare: false` and the `DATABASE_URL` pooler connection.
- Generate and apply the initial SQL migration against the configured Supabase project using `DIRECT_URL`.
- Update `docs/database-schema.md` and `docs/business-rules.md` to match the homogeneous audit model and the removal of `is_active`.

Out of scope: RLS policies and the `currencies` seed migration (Phase 0.5), repositories, use cases, and any feature-slice code.

## Capabilities

### New Capabilities

- `database-schema`: relational data model, audit metadata, and database-enforced invariants for global catalogs, user profiles, monthly budgets, and expenses.

### Modified Capabilities

- (none)

## Impact

- New files: `src/shared/infrastructure/db/schema.ts`, `src/shared/infrastructure/db/audit-columns.ts`, `src/shared/infrastructure/db/client.ts`, and `src/shared/infrastructure/db/migrations/`.
- Supabase `public` schema receives the initial tables, enums, constraints, and indexes; existing `auth.users` is referenced by FKs only.
- Dependencies: existing `drizzle-orm`, `drizzle-kit`, and `postgres` packages; no new dependencies.
- Documentation updated: `docs/database-schema.md`, `docs/business-rules.md`.
