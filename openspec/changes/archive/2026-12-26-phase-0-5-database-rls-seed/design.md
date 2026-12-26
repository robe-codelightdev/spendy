# Design

## Context

See `proposal.md` for motivation. The canonical schema in `src/shared/infrastructure/db/schema.ts` defines six tables in `public`, and Supabase's `ensure_rls` event trigger already enabled RLS on all of them, but no policies exist. `anon`, `authenticated`, and `service_role` exist in Supabase; `anon` and `authenticated` have broad table grants from default privileges. `auth.uid()` resolves the JWT subject from `request.jwt.claims`. The local database already has one confirmed user in `auth.users` and zero rows in `currencies`.

Drizzle-kit `0.31.x` supports `pgRole(...).existing()`, `pgPolicy(...)`, and `.enableRLS()` in `pgTable` definitions. The existing migration journal has one applied entry (`0000_initial_schema`); future migrations are ordered by journal timestamp, so applied migrations must not be edited.

## Goals / Non-Goals

**Goals:**

- Make RLS policy definitions reproducible from `schema.ts` and generated into SQL migrations.
- Enforce owner-based isolation for all user-owned tables without changing existing table DDL or constraints.
- Seed only the two MVP currencies with portable, actorless rows.
- Verify both policy metadata and role behavior against the configured Supabase database.

**Non-Goals:**

- No feature code, repositories, or use cases.
- No storage RLS policies.
- No triggers for domain-level invariants (for example immutable `profiles.base_currency_id` or closed-period budget immutability); those stay in domain/use cases.
- No privilege revocations or role changes; RLS policies are the access-control mechanism.

## Decisions

1. **Declare all policies in `schema.ts` with Drizzle helpers.**
   - Use existing Supabase roles via `pgRole("authenticated").existing()` and `pgRole("anon").existing()` (or equivalent existing role helpers) so migrations never create roles.
   - Each table opts into `.enableRLS()` and declares permissive policies with explicit names:
     - `currencies_select_authenticated`: `SELECT` for `authenticated` with no row filter (`true`), so seeded and soft-deleted currencies stay visible to authenticated clients.
     - `profiles_select_own`, `profiles_insert_own`, `profiles_update_own`: `id = (select auth.uid())`; update uses the predicate as both `USING` and `WITH CHECK`.
     - `<table>_select_own`, `<table>_insert_own`, `<table>_update_own` for `categories`, `payment_methods`, `monthly_budgets`, and `expenses`: `user_id = (select auth.uid())`, with update `USING` and `WITH CHECK` both enforcing ownership.
   - Use `(select auth.uid())` instead of bare `auth.uid()` so Postgres can treat it as an initPlan and avoid per-row re-evaluation.
   - Alternatives considered: raw custom SQL migration only (less discoverable, drifts from schema.ts) and `to public` policies with anonymous guards (unnecessarily broad). Explicit `authenticated` policies plus no `anon` policies keep anonymous denial structural.

2. **Deny deletes and writes by omission of policies rather than adding explicit deny policies.**
   - No `DELETE` policy exists for any table, so RLS denies hard deletes from `authenticated` and `anon` while soft-delete remains an `UPDATE`.
   - No insert/update/delete policies exist on `currencies`; only migrations or roles that bypass RLS (`service_role`, `postgres`) can mutate the catalog.
   - Permissive policies are additive, so absence of a policy means deny. Restrictive deny policies would be redundant.

3. **Do not add `FORCE ROW LEVEL SECURITY`.**
   - Table owner `postgres` and `service_role` already have `BYPASSRLS`; migrations and server-side administrative access must retain that behavior. Forcing RLS would only risk breaking owner-run operations without improving client isolation.

4. **Use two migrations: generated policy migration followed by a custom seed migration.**
   - Add policies and `.enableRLS()` to `schema.ts`, run `pnpm db:generate --name=rls_policies`, and inspect the generated `0001` SQL. It must only contain public-table RLS/policy statements and no `auth` schema DDL.
   - Run `pnpm db:generate --custom --name=seed_currencies` to create `0002_seed_currencies.sql` with a journal entry and no snapshot change, then add:
     ```sql
     INSERT INTO "public"."currencies" ("code", "symbol", "name", "decimal_digits")
     VALUES
       ('UYU', 'UY$', 'Uruguayan Peso', 2),
       ('USD', 'US$', 'US Dollar', 2)
     ON CONFLICT ("code") DO NOTHING;
     ```
   - `created_at`/`updated_at` use their `now()` defaults; `created_by`, `updated_by`, `deleted_at`, and `deleted_by` remain `NULL`. `ON CONFLICT DO NOTHING` makes reruns harmless and avoids overwriting catalog edits made by migrations or administrators.
   - Alternatives considered: literal admin UUID actors (couples the migration to one Auth project and breaks on fresh environments) and putting seed data in the policy migration (mixes concerns and complicates review/rollback).

5. **Verify with rollback-scoped SQL role simulation plus catalog checks.**
   - Inspect `pg_policies` for policy names, roles, commands, `USING`, and `WITH CHECK`, and `pg_class.relrowsecurity` to confirm RLS is enabled on all six tables.
   - Confirm the two seeded rows and their null actors/timestamps through read-only queries, and confirm `drizzle.__drizzle_migrations` has three entries.
   - Use transactions with `SET LOCAL ROLE authenticated` / `anon` and `set_config('request.jwt.claims', '{"sub":"<existing-user-uuid>","role":"authenticated"}', true)` to test; `postgres` is a member of both roles. For example, verify `authenticated` can read `currencies` while `anon` sees no rows, and create/update own-row fixtures as `authenticated` before `ROLLBACK` so no test data persists. Catalog inspection covers cross-user `WITH CHECK` clauses that cannot be exercised with a single real Auth user.
   - No persistent test data or new Auth users are created.

6. **Update existing documentation in place.**
   - `docs/database-schema.md`: add an RLS policy matrix, describe authenticated read-only access to `currencies`, anon denial, and no client hard deletes; document the seeded `UYU`/`USD` rows.
   - `docs/business-rules.md`: state that the MVP seed provides `UYU` and `USD`, currencies remain extensible through migrations, active state is still `deleted_at IS NULL`, and per-user RLS enforces owner isolation (with immutable base currency and closed-period rules remaining application/domain concerns).

## Risks / Trade-offs

- [RLS cannot enforce column-level business invariants] → Keep immutability rules in domain/use cases; consider triggers later if defense in depth is required.
- [`currencies` visibility includes soft-deleted rows] → UI and application queries filter `deleted_at IS NULL` for active selection while historical expenses still resolve currency metadata.
- [Default grants remain broad for client roles] → Policies deny by default for `anon` and restrict `authenticated` to intended operations; do not add permissive catch-all policies.
- [Drizzle-kit policy generation could emit unexpected DDL] → Review generated SQL before applying and ensure no `auth` DDL or role creation appears.
- [Seed `ON CONFLICT DO NOTHING` will not correct an existing row with different values] → Verification checks exact seeded values; future corrections should use an explicit new migration.
- [Behavioral tests need an Auth identity] → Use the existing confirmed user in rollback-only transactions and inspect policy expressions for cross-user cases.

## Migration Plan

1. Update `schema.ts` with existing roles, `.enableRLS()`, and policies; generate `0001` with Drizzle-kit and inspect it.
2. Generate the custom `0002_seed_currencies.sql` migration with Drizzle-kit and add the idempotent `INSERT ... ON CONFLICT DO NOTHING`.
3. Apply both with `pnpm db:migrate` against the configured `DIRECT_URL`.
4. Verify policy catalog, role behavior, seed rows, and migration journal.
5. Update `docs/database-schema.md` and `docs/business-rules.md`.
6. Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`, then confirm `git status` contains only intended change files.

Rollback, if needed before archival: drop the policies and delete the two seeded rows in a new forward migration rather than editing applied migrations.
