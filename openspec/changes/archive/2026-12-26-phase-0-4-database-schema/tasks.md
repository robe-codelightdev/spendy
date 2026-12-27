# Tasks

## 1. Schema and database client

- [x] 1.1 Create `src/shared/infrastructure/db/audit-columns.ts` exporting a helper that builds fresh `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`, and `deleted_by` columns with FK references to `auth.users.id`, supporting nullable actors for `currencies`; verify `pnpm typecheck` passes.
- [x] 1.2 Create `src/shared/infrastructure/db/schema.ts` with the external `auth.users` reference, `profile_theme` and `profile_locale` enums, and the six tables (`currencies`, `profiles`, `categories`, `payment_methods`, `monthly_budgets`, `expenses`) including all defaults, FKs, checks, the unique budget-period index, and supporting indexes from `design.md`; verify with `pnpm typecheck` and `pnpm lint`.
- [x] 1.3 Create `src/shared/infrastructure/db/client.ts` using `postgres` with `prepare: false`, validating `DATABASE_URL`, wiring the Drizzle schema, and caching the client outside production; verify `pnpm typecheck` and `pnpm lint`.

## 2. Migration generation and application

- [x] 2.1 Generate the initial SQL migration into `src/shared/infrastructure/db/migrations/` with `pnpm db:generate --name initial_schema`; inspect the SQL and verify it creates the six public tables and both enums, includes checks, indexes, and FKs to `auth.users`, and contains no DDL targeting the `auth` schema (if any `auth.users` FK is omitted, add explicit constraints before applying).
- [x] 2.2 Apply the migration to the configured Supabase database with `pnpm db:migrate` using `DIRECT_URL`; verify the command succeeds without errors.
- [x] 2.3 Run read-only catalog queries against the database to verify the six `public` tables, both enums, column nullability (including nullable currency actors and required user auditors), checks, unique/index definitions, and foreign keys to `auth.users` and parent tables; confirm no unexpected objects were created in `auth`.

## 3. Documentation alignment

- [x] 3.1 Update `docs/database-schema.md` so all six tables list full audit columns, `currencies` no longer includes `is_active` and documents nullable actors, and defaults/enums/constraints match the implemented schema; verify by comparing the document against `schema.ts`.
- [x] 3.2 Update `docs/business-rules.md` so audit metadata applies to all six tables, user-owned tables require actors, system-seeded `currencies` may have null actors, and active currencies are defined by `deleted_at IS NULL`; verify consistency with `docs/database-schema.md`.

## 4. Integration verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all pass.
- [x] 4.2 Verify `git status` shows only the intended schema, migration, client, and documentation changes, with `.env` untracked and unchanged.

## Workflow follow-up

- Archive the change, sync the `database-schema` capability into main specs, mark Phase 0.4 done in `docs/implementation-roadmap.md`, and commit after explicit user approval.
