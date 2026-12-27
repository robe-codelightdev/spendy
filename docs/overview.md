# Spendy — Project Overview & Tech Stack

## Project Overview

**Spendy** is a personal, mobile-first Progressive Web App (PWA) for monthly envelope-style expense tracking and budget control.
It is built to start as a fast, single-user personal finance tool with a clean, multi-tenant-ready database architecture so it can seamlessly scale to multiple users, multi-currency transactions, and external observability without structural rewrites.

## Tech Stack & Infrastructure

- **Framework:** Next.js (App Router, Full-Stack: UI + Server Actions + Route Handlers) with TypeScript (strict mode) and Tailwind CSS.
- **Deployment:** Vercel (Hobby/Serverless).
- **Database, Auth & Storage:** Supabase (PostgreSQL Serverless, Supabase Auth SSR via `@supabase/ssr`, Supabase Storage public bucket `avatars`).
- **ORM & Migrations:** Drizzle ORM (`drizzle-orm`, `postgres` driver with `prepare: false` for Supabase Transaction Pooler port `6543`) + `drizzle-kit` (SQL migrations via Direct Connection port `5432`, `schemaFilter: ['public']`).
- **Internationalization (i18n):** `next-intl` without URL route prefixes (driven by user profile `locale`, defaulting to `'es'`, supporting `'es'` and `'en'`).
- **PWA:** `@serwist/next` (installable mobile PWA with strict `NetworkOnly` strategy for financial data, Server Actions, and Supabase endpoints to prevent stale balances).
- **Icons:** `lucide-react` wrapped behind a domain semantic icon mapper (`CategoryIconRenderer`).
- **Observability:** Port-based (`Observability`). Initial stub `ConsoleObservability`, designed to swap cleanly to `SentryAxiomObservability` (`@sentry/nextjs` + `next-axiom`) and later `OtelGrafanaObservability` (OpenTelemetry / Grafana Alloy).
- **Testing & CI:** Vitest (`*.test.ts` in mirrored `tests/unit/` directory) + Playwright (`*.e2e.ts` in `tests/e2e/`), executed via GitHub Actions.

## Related Documentation

- [Architecture & folder structure](architecture.md)
- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
- [Coding conventions](coding-conventions.md)
- [PWA & security guardrails](pwa-security.md)
