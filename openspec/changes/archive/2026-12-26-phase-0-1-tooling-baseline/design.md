# Design

## Context

See `proposal.md` for motivation. The repository already has Next.js 16, TypeScript strict mode, ESLint, Tailwind, the required dependencies, and base scripts (`lint`, `typecheck`, `test:unit`, `db:*`). It has no `vitest.config.ts`, `drizzle.config.ts`, `.env.example`, or base test/source directories. The scaffold's `.gitignore` ignores every `.env*` file, including `.env.example`.

## Goals / Non-Goals

**Goals:**

- Establish one shared Vitest configuration for Node-based unit tests.
- Establish one Drizzle Kit configuration matching the documented schema and migrations paths.
- Standardize a single local `.env` file for both Next.js and Drizzle, with a tracked `.env.example` template.
- Provide the empty directory skeleton expected by the architecture docs.

**Non-Goals:**

- Adding runtime code, feature slices, or shared kernel types.
- Creating the database schema, migrations, or Supabase clients.
- Adding CI, Playwright, React testing environments, or environment-variable runtime validation.

## Decisions

- **Vitest config**: `vitest.config.ts` uses `defineConfig` from `vitest/config`, `environment: 'node'`, `include: ['tests/unit/**/*.test.ts']`, and an alias `@` -> `src` via `fileURLToPath(new URL('./src', import.meta.url))`. Tests will use explicit imports from `vitest` instead of globals, so no extra type configuration is needed. DOM testing is deferred until a concrete need exists.
- **Drizzle config**: `drizzle.config.ts` points `schema` to `./src/shared/infrastructure/db/schema.ts`, `out` to `./src/shared/infrastructure/db/migrations`, sets `dialect: 'postgresql'`, `schemaFilter: ['public']`, and reads `DIRECT_URL` from the environment for migrations. The bundled `dotenv` in `drizzle-kit` and Next.js both load `.env` automatically, so a single local `.env` works for both tools without adding a dependency. The schema file is intentionally created later in `phase-0-4-database-schema`; configuration may reference it now.
- **Environment files**: `.env.example` contains only the four variable names with placeholder values and comments. `.gitignore` keeps `.env*` ignored but adds `!.env.example` immediately after so the template is tracked while local secrets stay ignored.
- **Folder skeleton**: create `src/features`, `src/shared`, `tests/unit`, and `tests/e2e` with `.gitkeep` files. Feature subdirectories are deferred to their respective phases to avoid empty speculative structure.
- **No dependency or script changes**: all required packages and scripts already exist in `package.json`; this change only adds configuration and folders.

## Risks / Trade-offs

- [Drizzle commands cannot run until the schema exists in 0.4] -> Verify configuration with TypeScript and defer `db:generate` to the database schema change.
- [`pnpm test:unit` exits non-zero while no tests exist] -> Accept that this command becomes a required check starting in `phase-0-2-shared-kernel`; CI is deferred to a later change.
- [`.gitignore` negation easily misses or unignores too much] -> Verify with `git check-ignore -v .env .env.example` after editing.

## Migration Plan

Additive configuration-only change. No data or deployment migration. Rollback consists of removing the added config/folder files and reverting the `.gitignore` exception.
