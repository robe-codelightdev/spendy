# \$pendy

Personal, mobile-first Progressive Web App (PWA) for monthly envelope budgeting and expense tracking. Built with Next.js App Router, TypeScript, Tailwind CSS, Drizzle ORM, and Supabase using Clean Architecture and Feature Slices.

## Overview

**Spendy** helps you manage monthly budgets by category with strict financial invariants:

- **Monthly Envelope Budgets (`Year + Month + Category`):** Automatically initializes new months by copying allocated budgets from the previous period.
- **Historical Immutability:** Current month budgets can be adjusted anytime; past closed months remain read-only.
- **Occurrence-Date Imputation:** Expenses always deduct from the budget of the calendar month/year in which the expense occurred (timezone-aware), regardless of when it was logged.
- **Overdrafts Allowed:** Expenses can always be recorded even if a category balance goes negative.
- **Multi-Currency Ready:** Stores amounts in integer cents with immutable base-currency snapshots (`exchange_rate` + `base_amount_cents`).
- **PWA-First & Responsive:** Installable on mobile (bottom navigation bar) and adapted for desktop (left sidebar), with `NetworkOnly` caching rules for financial data so balances stay up to date.

## Tech Stack

- **Framework:** [Next.js](https://nextjs.org) (App Router, Full-Stack) + TypeScript + Tailwind CSS
- **Database, Auth & Storage:** [Supabase](https://supabase.com) (PostgreSQL, Auth SSR, Storage)
- **ORM & Migrations:** [Drizzle ORM](https://drizzle.team) + `drizzle-kit`
- **PWA & i18n:** `@serwist/next` + `next-intl` (`es` / `en`)
- **Testing & CI:** [Vitest](https://vitest.dev) + [Playwright](https://playwright.dev) + GitHub Actions
- **Spec-Driven Development:** [OpenSpec](https://github.com)

## Architecture

The codebase follows **Clean Architecture** organized into vertical **Feature Slices**:

```text
src/
├── app/            # Thin Next.js App Router layer (routing & layouts)
├── features/       # Vertical slices (auth, budgets, expenses, catalogs, profile)
│   └── <feature>/
│       ├── domain/          # Pure TypeScript entities, value objects, domain errors
│       ├── application/     # Use cases, DTOs, and output ports
│       ├── infrastructure/  # Drizzle/Supabase adapters & <feature>.container.ts
│       └── presentation/    # Server Actions, Zod schemas, React UI components
└── shared/         # Cross-cutting kernel (Result, Money, YearMonth, Observability, i18n)
tests/
├── unit/           # Mirror of src/ (*.test.ts via Vitest)
└── e2e/            # Critical mobile user flows (*.e2e.ts via Playwright)
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com
cd spendy
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Required variables:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase public key
- `DATABASE_URL` — Supabase Transaction Pooler URL (port `6543`) for Next.js runtime
- `DIRECT_URL` — Supabase Direct/Session URL (port `5432`) for Drizzle migrations

### 4. Run database migrations

```bash
pnpm db:migrate
```

### 5. Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `pnpm dev` — Start the Next.js development server
- `pnpm build` — Build the production application and service worker
- `pnpm start` — Run the production server
- `pnpm lint` — Run ESLint
- `pnpm typecheck` — Run TypeScript compiler checks (`tsc --noEmit`)
- `pnpm test:unit` — Run unit tests with Vitest
- `pnpm db:generate` — Generate SQL migrations from Drizzle schema
- `pnpm db:migrate` — Apply pending migrations to PostgreSQL
- `pnpm db:studio` — Open Drizzle Studio to inspect the database

## Deployment

Deployed on [Vercel](https://vercel.com) with automated CI checks via GitHub Actions on every push and pull request.

