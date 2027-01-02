# Spendy — Implementation Roadmap

Macro implementation plan, ordered by dependency. Each phase is delivered as one or more small OpenSpec changes (one vertical unit per change), following the cycle: **propose → apply → verify → archive**.

Progress convention: mark a checkbox only when its scope is implemented, verified with `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`, and its OpenSpec change is archived.

## Phase 0 — Technical Foundations

Split into small, independently reviewable changes:

### 0.1 Tooling baseline — `phase-0-1-tooling-baseline` (done)

- [x] TypeScript strict config, ESLint, Vitest config, Drizzle config, `.env` handling, scripts.
- [x] Folder skeleton: `src/features`, `src/shared`, `tests/unit`, `tests/e2e`.

### 0.2 Shared kernel — `phase-0-2-shared-kernel` (done)

- [x] `Result<T, E>`, `DomainError`, `Money`, `YearMonth`.
- [x] Unit tests for the shared kernel.

### 0.3 Shared ports — `phase-0-3-shared-ports` (done)

- [x] Ports: `Observability`, `FeatureFlags` (with `FeatureFlagKey`), `Clock`, `ExchangeRateProvider`.
- [x] Initial adapters: `ConsoleObservability`, `EnvFeatureFlags`, `StaticExchangeRateProvider`, `SystemClock`.
- [x] Unit tests for the initial adapters.

### 0.4 Database schema — `phase-0-4-database-schema` (done)

- [x] Drizzle `schema.ts` with all tables and audit columns.
- [x] Drizzle client (postgres driver, `prepare: false`).
- [x] Initial SQL migration generated and applied.

### 0.5 Database RLS and seed — `phase-0-5-database-rls-seed` (done)

- [x] RLS policies (`auth.uid() = user_id`) for business tables.
- [x] `currencies` seed migration.
- [x] Verification of policies and seed data.

### 0.6 Supabase SSR clients — `phase-0-6-supabase-ssr` (done)

- [x] Supabase public config (`config.ts`), browser client (`browser-client.ts`), request-scoped server client (`server-client.ts`) with read-only Server Component cookie tolerance, and proxy session refresh (`update-session.ts` + `src/proxy.ts`) calling `getClaims()` with no auth redirects; with `cacheComponents`, session reads stay dynamic.

### 0.7 i18n setup — `phase-0-7-i18n` (done)

- [x] `next-intl` setup without URL prefixes.
- [x] `messages/{locale}/{namespace}.json` catalogs with base structure.

### 0.8 CI workflow — `phase-0-8-ci` (done)

- [x] GitHub Actions workflow running lint, typecheck, and unit tests.

**Deliverable:** project builds, database migrated with RLS and seed, base tests passing in CI.

## Phase 1 — Auth

Split into small, independently reviewable changes:

### 1.1 Auth core — `phase-1-1-auth-core` (done)

- [x] Auth domain types/errors and `AuthGateway` and `ProfileProvisioner` ports.
- [x] Login, password recovery, password update, logout, auth callback, and authenticated-user use cases with DTOs.
- [x] Unit tests for auth use cases with in-memory fakes.

### 1.2 Supabase auth gateway — `phase-1-2-supabase-auth-gateway` (done)

- [x] `SupabaseAuthGateway` over the request-scoped Supabase server client.
- [x] `auth.container.ts` wiring and unit tests for gateway behavior and error mapping.

### 1.3 Initial profile provisioning — `phase-1-3-initial-profile` (done)

- [x] `DrizzleProfileProvisioner` creating the user's initial profile idempotently on first sign-in with default locale, timezone, and `UYU` base currency.
- [x] Container wiring and unit tests for provisioning behavior.

### 1.4 Auth callback route — `phase-1-4-auth-callback` (done)

- [x] `src/app/auth/callback/route.ts` exchanging the auth code for a session, provisioning the initial profile, and redirecting to a safe `next` path or the authenticated landing (`/dashboard` as updated in 1.5).
- [x] Redirect and error handling for callback outcomes, with use-case tests.

### 1.5 Login flow and protected shell — `phase-1-5-login-flow` (done)

- [x] Shared callable route builders in `src/shared/presentation/routes.ts` for `/`, `/auth/login`, `/auth/callback`, and `/dashboard` with encoded query parameters and dynamic segment encoding; callback failures redirect to `/auth/login` and success defaults to `/dashboard`.
- [x] `auth` i18n namespace (`es`/`en`), semantic UI tokens and Plus Jakarta Sans in `src/app/layout.tsx` / `src/app/globals.css`, centered `src/app/auth/layout.tsx` shell, and minimal protected shell.
- [x] Proxy forwards internal `x-pathname` metadata (`pathname + search`, overwriting client values) while remaining free of auth decisions and redirects.
- [x] Protected layout guard in `src/app/(protected)/layout.tsx` using the server-verified reusable `requireAuthenticatedUser` helper, `/dashboard` placeholder with logout action/control, and authenticated-visitor redirects from `/` and `/auth/login` to `/dashboard` (public pages fail open on lookup errors).
- [x] Login Zod schema, Server Action, and mobile-first form at `src/app/auth/login/page.tsx` with callback error feedback, safe `next` handling, and success redirect to validation target or `/dashboard`; `/` remains the public welcome page.
- [x] Documentation updates for the route contract, proxy metadata, protected guard layering, login/logout flow, and roadmap.

### 1.6 Shared form fields — `phase-1-6-shared-form-fields` (done)

- [x] Shared presentational form components (`TextField`, `PasswordField`, `FormMessage`) under `src/shared/presentation/components/` with accessible error wiring and password visibility toggle.
- [x] Move show/hide password labels to the `common` i18n namespace (`es`/`en`) while keeping feature validation keys in the `auth` namespace.
- [x] Refactor `LoginForm` to compose the shared components with no behavior change.
- [x] Documentation updates for shared presentation components and roadmap.

**Deliverable:** login and future auth forms share accessible form primitives instead of duplicating input, password toggle, and error message markup.

**Depends on:** Phase 1.5.

### 1.7 Password recovery flow — `phase-1-7-password-recovery` (pending final verification)

- [x] Recovery and reset-password messages in the `auth` i18n namespace for `es` and `en`, with recovery-compatible callback link-failure copy.
- [x] `APP_URL` origin validation (`src/shared/infrastructure/app-url.ts`), recovery redirect builder, and route builders for `/auth/recover` and `/auth/reset-password`.
- [x] Recovery Zod schema, Server Action, and mobile-first form following the prototype's recover card at `auth/recover/page.tsx`, sending the recovery link through the auth callback with `next=/auth/reset-password` and showing neutral feedback.
- [x] Reset-password Zod schema, Server Action using `UpdatePasswordUseCase`, and mobile-first form at `auth/reset-password/page.tsx` with server-verified session guard and expired-link state.
- [x] Unit tests for schemas, actions, helpers, and routes; architecture/security/README documentation; and request-time session reads with `io()` to avoid prerender `Date.now()` errors.
- [ ] Manual full recovery verification with Supabase: local password update was verified manually, but the neutral confirmation, invalid/expired and weak/same-password feedback paths, and the documented redirect allowlist/`APP_URL` setup still require confirmation.

**Deliverable:** users can sign in, reach a protected dashboard placeholder, sign out, recover access through the callback and reset-password flow, complete auth callbacks, and access protected routes guarded server-side by verified Supabase users; profiles are created on first sign-in.

**Depends on:** Phase 0.

### 1.8 Shared UI primitives — `phase-1-8-shared-ui-components` (done)

- [x] Shared `Button`, `Card`, and `TextLink` primitives under `src/shared/presentation/components/` with preset styles (`primary`, `secondary`, `active` for buttons), native attribute passthrough, and deterministic caller overrides via `tailwind-merge`.
- [x] Auth composites (`AuthCard`, `AuthHeader`) and refactor of auth pages/forms, logout, and the public welcome CTA to compose the shared primitives with visual and behavior parity.
- [x] Unit tests for button preset/override resolution and documentation updates for shared UI components and architecture.

**Deliverable:** repeated auth button, card, header, and inline-link patterns are standardized in reusable primitives with customizable presets.

**Depends on:** Phase 1.6 and Phase 1.7.

### 1.9 Brand logo and favicon — `phase-1-9-brand-logo-and-favicon` (done)

- [x] Add the supplied SVG brand assets: the full logo and the `$` isotipo, keeping the wordmark color driven by `currentColor`/semantic foreground tokens so it adapts to light and dark themes, while the isotipo keeps its brand green; decide and document whether the same green works in both themes or needs a dedicated theme-aware brand-green token based on contrast.
- [x] Create reusable presentational brand components for the full logo and isotipo, replace the inline login `$` SVG with the shared mark, and use the full logo wherever the brand appears, preserving accessible naming/hiding.
- [x] Replace the default favicon with the isotipo SVG through Next.js App Router icon metadata, verify the tab icon in browsers, and add unit tests for any variant/token resolution logic.
- [x] Update architecture/brand documentation and manually verify logo colors, contrast, and favicon in both themes.

**Deliverable:** Spendy uses its own SVG logo with a theme-adaptive wordmark and green `$` isotipo across auth surfaces, and the browser tab shows the isotipo-based favicon instead of the default Next.js icon.

**Depends on:** Phase 1.5 and Phase 1.8.

## Phase 2 — Profile

Split into small, independently reviewable changes:

### 2.1 Profile core — `phase-2-1-profile-core` (done)

- [x] `profile` domain entity/value objects and errors, including allowed theme/locale values, IANA `timezone` validation, and field bounds.
- [x] `ProfileRepository` port, `GetProfile` / `UpdateProfile` use cases with DTOs, and rejection of `base_currency_id` mutation in the domain/use-case layer.
- [x] `DrizzleProfileRepository` with audit column updates (`updated_at`, `updated_by`) and `profile.container.ts` wiring.
- [x] Unit tests for profile domain rules, use cases with in-memory fakes, repository behavior, and container.

**Depends on:** Phase 1.

### 2.2 Base currency immutability — `phase-2-2-base-currency-immutability`

- [ ] SQL migration enforcing `profiles.base_currency_id` immutability (and protecting other immutable profile columns such as `id`, `email`, and creation audit fields) against direct authenticated updates.
- [ ] Verification of the migration and updated schema/security documentation for profile immutability.

**Depends on:** Phase 2.1.

### 2.3 Profile settings screen — `phase-2-3-profile-settings`

- [ ] Route builder and protected route `/settings`, i18n namespace/messages (`es`/`en`), and feature flag checks at page/action entry boundaries.
- [ ] Mobile-first settings screen with profile header/edit for `full_name`, preferences for `theme`, `locale`, and `timezone`, read-only locked `base_currency_id` with explanatory copy, and the existing logout control.
- [ ] Zod schema and Server Action for profile updates with safe validation/error mapping and audit actor wiring.
- [ ] Unit tests for schema, action, route builders, and messages; documentation updates.

Catalog navigation links (categories, payment methods, currencies) are deferred to Phase 3 so settings never link to missing routes.

**Depends on:** Phase 2.1 and 2.2.

### 2.4 Avatar upload — `phase-2-4-avatar-storage`

- [ ] Supabase Storage `avatars` bucket and RLS policy restricting objects to `avatars/{auth.uid()}/*`, with the read-access model documented.
- [ ] Avatar storage port/adapter, server-side MIME/size validation, upload/replace flow, and `avatar_url` persistence through the profile use case.
- [ ] Avatar UI with image preview, initials fallback, upload/replace states, and tests for validation, storage behavior, and error mapping.
- [ ] Security documentation updates for Storage policies and upload constraints.

**Depends on:** Phase 2.3.

### 2.5 Preferences applied — `phase-2-5-preferences-applied`

- [ ] Resolve the request locale from the authenticated user profile in i18n request configuration, falling back to `es` for unauthenticated/public requests.
- [ ] Apply the persisted profile theme to the root document (e.g. `next-themes`) so the settings toggle takes effect across the app.
- [ ] Refresh/revalidate after preference updates and update Phase 6 scope to remove duplicated theme/i18n work.
- [ ] Unit tests for locale resolution and verification of theme/locale switching; documentation updates.

**Depends on:** Phase 2.3.

**Deliverable:** users can view and edit their profile and preferences, upload an avatar, rely on an immutable base currency, and see locale/theme changes applied across the protected app; base-currency immutability is enforced in both use cases and the database.

**Depends on:** Phase 1.

## Phase 3 — Catalogs

Suggested change: `phase-3-catalogs`

- [ ] `catalogs` feature slice: `categories` CRUD with soft-delete, `icon_key`, `color`, `sort_order`, `default_budget_cents`.
- [ ] `payment_methods` CRUD with soft-delete.
- [ ] Default categories and payment methods seed on profile creation/onboarding.
- [ ] Catalogs settings screen (`settings/catalogs/page.tsx`) and catalog navigation links from `/settings`.
- [ ] `CategoryIconRenderer` semantic icon mapping.

**Depends on:** Phase 2.

## Phase 4 — Monthly Budgets

Suggested change: `phase-4-budgets`

- [ ] `budgets` feature slice: `MonthlyBudget` entity and repository.
- [ ] Lazy period initialization in a DB transaction (copy previous period or use `default_budget_cents`).
- [ ] Edit `allocated_amount_cents` only for the current month (per `profile.timezone`).
- [ ] Reject closed-period mutations with `ClosedBudgetPeriodError`.
- [ ] Remaining balance from `SUM(base_amount_cents)`.
- [ ] Dashboard `(protected)/dashboard/page.tsx` and period navigation (`PeriodProvider`).

**Depends on:** Phase 3 (expense aggregation completes in Phase 5).

## Phase 5 — Expenses

Suggested change: `phase-5-expenses`

- [ ] `expenses` feature slice: create, edit, list, soft-delete.
- [ ] Timezone-aware imputation of `expense_occurred_at` into `budget_year` / `budget_month`.
- [ ] Multi-currency snapshot: `amount_cents`, `currency_id`, `exchange_rate`, immutable `base_amount_cents`, manual rate override.
- [ ] Allow overdrafts (no non-negative remaining validation).
- [ ] Screens `expenses/page.tsx` and `expenses/new/page.tsx` plus mobile expense form.
- [ ] Full integration with the budgets dashboard.

**Depends on:** Phases 3 and 4.

## Phase 6 — App Shell and Mobile UX

Suggested change: `phase-6-app-shell`

- [ ] Protected navigation shell and mobile-first layout, empty/loading/error states.
- [ ] Theme polish across the protected app shell (persistence and application landed in Phase 2.5).
- [ ] Complete translations in `es.json` and `en.json`.

**Depends on:** Phases 1–5.

## Phase 7 — PWA and Hardening

Suggested change: `phase-7-pwa-hardening`

- [ ] `manifest.ts`, icons in `public/icons`, `sw.ts` with `@serwist/next`.
- [ ] `NetworkOnly` strategy for `/api/**`, Supabase and `Next-Action` requests.
- [ ] RLS and security guardrails review.
- [ ] Playwright E2E tests for critical flows.
- [ ] Observability and feature flags applied at entry boundaries.

**Depends on:** Complete business flow (Phases 1–6).

## Phase 8 — Post-MVP

Suggested change: `phase-8-post-mvp`

- [ ] `SentryAxiomObservability`.
- [ ] Real `ExchangeRateProvider` and removal of temporary `multi_currency_snapshot` flag.
- [ ] Vercel deployment and production verification.

**Depends on:** Phase 7.

## OpenSpec Workflow

- Optional exploration: `openspec explore` (`/opsx-explore`) when requirements are unclear.
- Planning: `openspec propose` (`/opsx-propose`) creates `proposal.md`, `specs/**/spec.md`, `design.md`, and `tasks.md`.
- Implementation: `openspec apply` (`/opsx-apply`) executes and checks off `tasks.md`.
- Archive: `openspec archive` (`/opsx-archive`) moves the completed change to `openspec/changes/archive/` and updates main specs (or run `openspec sync` first with `/opsx-sync`).
- Updates to an existing change: `openspec update change` (`/opsx-update`).
