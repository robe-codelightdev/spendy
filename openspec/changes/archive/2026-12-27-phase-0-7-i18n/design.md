# Design

## Context

See `proposal.md` for motivation. The project is a Next.js 16 App Router application with `cacheComponents: true`, `@supabase/ssr` proxy session refresh, and no existing i18n wiring. `next-intl@4.17.5` is already installed. The codebase currently renders the default Next.js template with hardcoded English content and `<html lang="en">`.

Constraints that shape the approach:
- No URL locale prefixes (locale is a user preference, not a route segment).
- Default locale is `es`; supported locales are `es` and `en` (aligned with `profile_locale` DB enum).
- User-facing UI strings must live under `src/shared/infrastructure/i18n/` (project convention).
- `cacheComponents` is enabled, so request-time data access (`cookies()`, `headers()`) must be handled deliberately.
- Phase 0.7 has no auth/profile runtime; Phase 2 will source locale from `profiles.locale`.

## Goals / Non-Goals

**Goals:**
- Establish one server-side source for locale resolution and message composition.
- Wire `next-intl` for App Router without locale routing.
- Provide a typed, scalable message catalog structure (per locale, per namespace).
- Make the default render language-correct (`lang="es"`) and prove translation lookup with a smoke-proof key.

**Non-Goals:**
- Locale switching UI, profile-driven locale persistence, or cookie-based locale selection.
- Translating the full starter template or defining feature-domain message catalogs beyond `common`.
- URL-based locale routing, locale middleware/proxy, or SEO/public multilingual routing.
- Message extraction tooling or CI checks for missing translations.

## Decisions

### 1. Locale source is fixed in Phase 0.7, centralized in request config
- **Decision:** `request.ts` resolves locale as the fixed default `es` (validated against supported locales). It does not read cookies, headers, session, or profile.
- **Rationale:** Avoids introducing request-time data for i18n while no profile/auth locale source exists, keeping cacheComponents behavior predictable. A single resolver makes Phase 2 a localized change.
- **Alternatives considered:**
  - Cookie-based locale now: workable, but adds runtime data and a temporary source not owned by profile.
  - Read profile locale now: not possible before Phase 1/2.

### 2. Use next-intl "without i18n routing" pattern with custom request path
- **Decision:** Use `getRequestConfig` in `src/shared/infrastructure/i18n/request.ts`, wrap `next.config.ts` with `createNextIntlPlugin('./src/shared/infrastructure/i18n/request.ts')`, and provide `NextIntlClientProvider` in `src/app/layout.tsx`.
- **Rationale:** Matches the no-URL-prefix requirement and the project's i18n infrastructure location. The plugin accepts a custom path, so we do not need the default `src/i18n/request.ts`.
- **Alternatives considered:**
  - Default `src/i18n/request.ts` path: simpler plugin setup but conflicts with the project's infrastructure convention.
  - Locale-routing setup (`[locale]` segment + middleware): rejected by product/URL requirement.

### 3. Message catalogs use per-locale namespace files composed by request config
- **Decision:** Store messages at `src/shared/infrastructure/i18n/messages/{locale}/{namespace}.json`. Each file exports the namespace content only; `request.ts` mounts namespace keys when composing `messages`.
- **Rationale:** Scales by feature namespace without a monolithic file, keeps ownership aligned with feature slices, and preserves explicit imports/composition in shared infrastructure.
- **Alternatives considered:**
  - Single `messages/es.json` and `messages/en.json`: smallest start but grows into a merge-conflict hotspot.
  - Colocate message files inside each feature slice: stronger colocation but conflicts with the "UI strings live exclusively in shared i18n" convention and creates awkward cross-layer imports.
  - Namespace-root inside each file (`{ "common": { ... } }`): equivalent; rejected to avoid repeating the mounted key.

### 4. Translation key convention (docs update during implementation)
- **Decision:** Namespaces are mounted by `request.ts` (`common`, later `auth`, `budgets`, `expenses`, `catalogs`, `profile`). Keys inside namespace files use camelCase and semantic names (`preferences`, not UI copy literals). Nested groups are allowed when a namespace grows (`actions.save`).
- **Rationale:** Matches TypeScript naming style and next-intl key access (`getTranslations('common')`, `t('preferences')`).
- **Alternatives considered:**
  - snake_case keys: inconsistent with TS code style.
  - Flat global keys without namespaces: does not scale.

### 5. Type the i18n contract from the composed English/default shape
- **Decision:** Add `next-intl` module augmentation (`AppConfig`) for `Locale` and `Messages`, with `Messages` composed from the default-locale namespace files.
- **Rationale:** Gives compile-time safety for locale values and translation namespaces/keys with minimal setup.
- **Alternatives considered:**
  - Untyped messages: simpler but loses the main safety benefit.
  - Message declaration generation (`createMessagesDeclaration`): useful for stricter argument typing later, not needed for Phase 0.7.

### 6. Smoke proof uses a server-rendered key
- **Decision:** Replace a small part of the starter page with a server-rendered `common.preferences` paragraph.
- **Rationale:** Proves request config, provider wiring, and message lookup end-to-end. Server Component translation keeps the proof aligned with the default rendering path.
- **Alternatives considered:**
  - No visible UI change: compile-only confidence.
  - Client component proof: unnecessary for this phase.

## Risks / Trade-offs

- [Convention drift] `docs/architecture.md` and `docs/coding-conventions.md` currently describe a single `messages/{es,en}.json` pair. → Update both docs in the same change.
- [cacheComponents runtime data] A future locale source that reads cookies/session/profile introduces request-time data. → Keep locale resolution in `request.ts` and follow the Next.js cacheComponents/auth pattern when adding dynamic locale resolution.
- [Namespace growth discipline] Explicit imports in `request.ts` require one registration line per namespace. → Acceptable small cost; keeps composition visible and type-safe.
- [Starter page churn] The smoke-proof touches `page.tsx`, which will be replaced by real screens. → Keep the proof minimal.

## Migration Plan

1. Add i18n infrastructure files and message catalogs.
2. Wire plugin and layout/provider.
3. Add smoke-proof translation and update docs.
4. Verify with `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`.
5. Rollback is a normal git revert; no data/schema migration.

## Open Questions

- None. (Translation key naming convention is not currently written in docs; this design records the initial convention to be added to `docs/coding-conventions.md` during implementation.)
