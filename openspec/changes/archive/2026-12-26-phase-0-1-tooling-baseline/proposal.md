# Proposal

## Why

Spendy has its core dependencies and Next.js scaffold in place, but the shared tooling contracts (Vitest config, Drizzle config, environment template, and folder skeleton) are still missing. Establishing these baseline conventions now prevents ad-hoc configuration and keeps later features consistent with the documented architecture.

## What Changes

- Add `vitest.config.ts` for Node-based unit tests discovered under `tests/unit/**/*.test.ts`, with the `@` alias resolving to `src`.
- Add `drizzle.config.ts` targeting `src/shared/infrastructure/db/schema.ts`, writing migrations to `src/shared/infrastructure/db/migrations`, using PostgreSQL with `schemaFilter: ['public']` and `DIRECT_URL` as the migration connection URL.
- Add `.env.example` documenting the four required environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, `DIRECT_URL`) with placeholder values only.
- Keep a single local `.env` file for both Next.js and Drizzle, and update `.gitignore` so `.env.example` is tracked while local environment files remain ignored.
- Create the base directory skeleton (`src/features`, `src/shared`, `tests/unit`, `tests/e2e`) tracked with `.gitkeep` files.
- Keep the existing Next.js, TypeScript, ESLint, Tailwind, and package scripts unchanged; add no runtime features or dependencies.

## Capabilities

### New Capabilities

None. This is a pure tooling and repository-configuration change with no runtime behavior; the change is marked `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- Affected files: `vitest.config.ts`, `drizzle.config.ts`, `.env.example`, `.gitignore`, and `.gitkeep` placeholders in the base directory skeleton.
- No production code, API, database schema, or dependency changes.
- CI is intentionally deferred to a later Phase 0 change once unit tests exist.
