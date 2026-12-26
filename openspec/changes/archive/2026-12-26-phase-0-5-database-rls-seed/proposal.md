# Proposal

## Why

The initial schema enables Row Level Security on all six tables through Supabase, but no policies exist yet, so authenticated users cannot access any data. The `currencies` catalog is also empty, leaving profiles without a base currency to reference. Phase 0.5 defines the per-user isolation rules and seeds the MVP currencies so feature slices can start safely.

## What Changes

- Declare Row Level Security policies in the Drizzle schema and generate a migration for them:
  - `currencies`: `SELECT` for `authenticated` over all rows (including soft-deleted currencies needed by historical records); no client write policies.
  - `profiles`: `SELECT`, `INSERT`, and `UPDATE` restricted to `id = auth.uid()`.
  - `categories`, `payment_methods`, `monthly_budgets`, and `expenses`: `SELECT`, `INSERT`, and `UPDATE` restricted to `user_id = auth.uid()`, with `USING` and `WITH CHECK` on updates so rows cannot be reassigned to another user.
  - No policies for `anon`, no `DELETE` policies for client roles, and no changes to `service_role`/`postgres` bypass behavior.
- Add a separate custom seed migration for the MVP currencies:
  - `UYU`: symbol `UY$`, name `Uruguayan Peso`, `decimal_digits = 2`.
  - `USD`: symbol `US$`, name `US Dollar`, `decimal_digits = 2`.
  - Seed rows use `created_by = NULL` and `updated_by = NULL`, and are inserted idempotently with `ON CONFLICT (code) DO NOTHING`.
- Apply both migrations to the configured Supabase project and verify policies, role isolation, seed rows, and that the `auth` schema remains untouched.
- Update `docs/database-schema.md` and `docs/business-rules.md` to document RLS access rules and the seeded currencies.

Out of scope: application repositories, use cases, feature-slice code, RLS policies for Supabase Storage, and database triggers for invariants such as immutable `profiles.base_currency_id` or read-only closed budget periods (those remain domain/use-case responsibilities).

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `database-schema`: adds requirement-level behavior for Row Level Security isolation, catalog read access, and seeded MVP currencies.

## Impact

- Modified files: `src/shared/infrastructure/db/schema.ts`, `docs/database-schema.md`, and `docs/business-rules.md`.
- New migrations under `src/shared/infrastructure/db/migrations/` for RLS policies and currency seed data, plus updated Drizzle metadata snapshots.
- Supabase `public` schema gains RLS policies and two `currencies` rows; `auth` schema is not modified.
- Dependencies: existing `drizzle-orm`, `drizzle-kit`, and `postgres` packages; no new dependencies.
