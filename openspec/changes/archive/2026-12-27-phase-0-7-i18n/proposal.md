# Proposal

## Why

Spendy requires a single, project-owned i18n foundation before UI features (auth, budgets, settings) are built. The roadmap defines Phase 0.7 as the `next-intl` setup without URL prefixes, with Spanish as the default locale and English support, but the codebase currently has no locale resolution, message catalog, or translation wiring.

## What Changes

- Add `next-intl` App Router setup for locale-based content without URL route prefixes.
- Add a single server-side locale/messages source in `src/shared/infrastructure/i18n/request.ts` that resolves the active locale (default `es` in Phase 0.7) and composes messages.
- Add message catalogs under `src/shared/infrastructure/i18n/messages/{locale}/{namespace}.json` with an initial `common` namespace (`preferences` key) for `es` and `en`.
- Add TypeScript augmentation for `next-intl` (`Locale` and composed `Messages`) in the shared i18n infrastructure.
- Wire `next.config.ts` to the `next-intl` plugin using the project request config path.
- Wire `src/app/layout.tsx` to provide `NextIntlClientProvider` and set `<html lang={locale}>` from the resolved locale.
- Add a minimal smoke-proof translation in `src/app/page.tsx` using `common.preferences`.
- Update project docs (`docs/architecture.md`, `docs/coding-conventions.md`) to reflect the per-locale/per-namespace message catalog convention.

## Capabilities

### New Capabilities
- `i18n`: Request-scoped locale resolution and message catalog composition for UI translations without URL prefixes, with typed `es`/`en` locales and a default `es` seam for future profile-driven locale selection.

### Modified Capabilities

## Impact

- Affected code: `next.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, and new files under `src/shared/infrastructure/i18n/`.
- Dependencies: uses existing `next-intl@4.17.5` dependency; no new packages expected.
- Documentation: `docs/architecture.md`, `docs/coding-conventions.md` (message catalog convention).
- Related future work: Phase 2 profile locale (`profiles.locale`) will replace the fixed default by extending only the request locale resolver.
- No database, API, Supabase, or Service Worker behavior changes.
