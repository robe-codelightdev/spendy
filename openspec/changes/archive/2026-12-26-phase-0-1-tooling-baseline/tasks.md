# Tasks

## 1. Vitest Configuration

- [x] 1.1 Add `vitest.config.ts` with `environment: 'node'`, `include: ['tests/unit/**/*.test.ts']`, and the `@` alias resolving to `src`; verify `pnpm typecheck` passes and `pnpm exec vitest run --passWithNoTests` exits 0

## 2. Drizzle and Environment Configuration

- [x] 2.1 Add `drizzle.config.ts` with PostgreSQL dialect, `schema: './src/shared/infrastructure/db/schema.ts'`, `out: './src/shared/infrastructure/db/migrations'`, `schemaFilter: ['public']`, and `dbCredentials.url` read from `DIRECT_URL`; verify `pnpm typecheck` passes and the configured paths match `docs/architecture.md`
- [x] 2.2 Add `.env.example` documenting `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, and `DIRECT_URL` with placeholders only; verify it contains no real credentials
- [x] 2.3 Update `.gitignore` with `!.env.example` after `.env*`; verify `git check-ignore -v .env` reports the file as ignored and `git check-ignore -v .env.example` reports it as not ignored

## 3. Directory Skeleton

- [x] 3.1 Create `.gitkeep` placeholders in `src/features`, `src/shared`, `tests/unit`, and `tests/e2e`; verify all four directories exist and are visible to `git status --short`

## 4. Verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm exec vitest run --passWithNoTests`; verify all exit 0
- [x] 4.2 Review `git status --short` and `git diff --stat`; verify the change only adds configuration, the env template, and the directory skeleton, with no runtime code or dependency changes

## Workflow follow-up

- Archive the change after review and verification are satisfied.
- Mark the Phase 0.1 items complete in `docs/implementation-roadmap.md` once the change is archived.
