<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Spendy — Agent Guide

Spendy is a personal, mobile-first PWA for monthly envelope budgeting and expense tracking.

## Project documentation

Read the relevant document before changing code:

- [Project overview & tech stack](docs/overview.md)
- [Architecture & folder structure](docs/architecture.md)
- [Business rules & invariants](docs/business-rules.md)
- [Database schema](docs/database-schema.md)
- [Coding conventions](docs/coding-conventions.md)
- [Commit conventions](docs/commit-conventions.md)
- [PWA & security guardrails](docs/pwa-security.md)
- [OpenSpec project index](openspec/project.md)

## Non-negotiable rules

- Write all code, identifiers, file names, SQL columns, commits, and comments strictly in English; UI strings live only in `src/shared/infrastructure/i18n/messages/{es,en}.json`.
- Follow Clean Architecture dependency rules: `domain/` has zero external imports; `application/` depends only on `domain/` and shared ports; `infrastructure/` implements ports; `presentation/` and `src/app/` get use cases from `<feature>.container.ts`.
- No `I` prefix on interfaces; implementations use `<Technology><PortName>`; one primary class/interface per file; no `index.ts` barrels in `src/features/`.
- Never cache dynamic financial data in the Service Worker; enforce `NetworkOnly` for `/api/**`, Supabase, and `Next-Action` requests.
- Never hard-delete business data; use soft-delete plus audit columns and RLS (`auth.uid() = user_id`).
- Verify with `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` when applicable.
