# Tasks

## 1. RLS Policy Schema

- [x] 1.1 Update `src/shared/infrastructure/db/schema.ts` to declare existing Supabase roles, call `.enableRLS()` on all six tables, and add the permissive `pgPolicy` definitions from `design.md` (`currencies` authenticated select only; own-row select/insert/update for `profiles` and the four user-owned business tables); verify with `pnpm typecheck` and `pnpm lint`.
- [x] 1.2 Generate the policy migration with `pnpm db:generate --name=rls_policies` and inspect the generated SQL to confirm all six tables enable RLS, all 16 policies target `authenticated`, no `anon` policy exists, no delete policy or currency write policy exists, and there is no `auth` schema DDL or role creation; verify the new migration and journal entry exist.
- [x] 1.3 Update `docs/database-schema.md` with an RLS access matrix covering authenticated/anon permissions, read-only currency catalog, and denied hard deletes; verify the documented policies match the declarations in `schema.ts`.

## 2. Currency Seed Migration

- [x] 2.1 Generate the custom seed migration with `pnpm db:generate --custom --name=seed_currencies`, then add the idempotent insert for `UYU` (`UY$`, `Uruguayan Peso`, `decimal_digits = 2`) and `USD` (`US$`, `US Dollar`, `decimal_digits = 2`) with `ON CONFLICT ("code") DO NOTHING`; verify the SQL inserts only those two rows, leaves actors and `deleted_at` null, and does not alter the schema snapshot.
- [x] 2.2 Apply all pending migrations with `pnpm db:migrate` and verify the command reports success without re-running `0000_initial_schema`.
- [x] 2.3 Update `docs/database-schema.md` to list the seeded `UYU`/`USD` rows and update `docs/business-rules.md` to state the MVP currency seed, extensibility through migrations, and per-user RLS ownership; verify the documentation matches the applied seed values and existing active-currency rule.

## 3. Supabase Verification

- [x] 3.1 Run read-only catalog queries against Supabase to verify RLS is enabled on all six tables and `pg_policies` contains the exact policy names, `authenticated` roles, commands, and `USING`/`WITH CHECK` expressions for own-row isolation, with no `anon` or `DELETE` policies.
- [x] 3.2 Run rollback-scoped SQL checks with `SET LOCAL ROLE` and simulated `request.jwt.claims` using the existing confirmed user UUID to verify `anon` sees no rows and cannot write, `authenticated` reads active and soft-deleted currencies, can create/update own-row fixtures, cannot write currencies or hard-delete, and cannot change a profile id to another user; verify all checks pass and no fixture rows persist after rollback.
- [x] 3.3 Verify the database contains exactly the two seeded currencies with expected values, null actors and `deleted_at`, and populated `created_at`/`updated_at`; verify `drizzle.__drizzle_migrations` records three applied migrations and `auth.users` remains unchanged.

## 4. Integration Checks

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all pass.
- [x] 4.2 Review `git status` and the diff to confirm only the intended schema, migration, metadata, and documentation files changed, `.env` remains ignored and unchanged, and no already-applied migration was edited.

## Workflow follow-up

- After review and approval: sync the `database-schema` spec, archive `phase-0-5-database-rls-seed`, mark Phase 0.5 done in `docs/implementation-roadmap.md`, and create commits.
