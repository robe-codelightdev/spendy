# Tasks

## 1. i18n foundation

- [x] 1.1 Create `src/shared/infrastructure/i18n/messages/es/common.json` and `src/shared/infrastructure/i18n/messages/en/common.json` with the `preferences` message content (no root namespace key), and verify both files exist with the same key structure.
- [x] 1.2 Create `src/shared/infrastructure/i18n/request.ts` that exports supported locales/default locale (`es`), resolves the active locale as the fixed default, composes namespaced messages (`common`), and exports default `getRequestConfig`; verify `pnpm typecheck` passes.
- [x] 1.3 Create `src/shared/infrastructure/i18n/i18n.d.ts` with `next-intl` `AppConfig` augmentation for `Locale` and composed `Messages`; verify `pnpm typecheck` catches an invalid locale/namespace in a local type assertion or editor/typecheck check.

## 2. Next.js integration and smoke proof

- [x] 2.1 Update `next.config.ts` to wrap config with `createNextIntlPlugin('./src/shared/infrastructure/i18n/request.ts')`; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 2.2 Update `src/app/layout.tsx` to resolve locale with `getLocale()`, set `<html lang={locale}>`, and wrap children with `NextIntlClientProvider`; verify the rendered root HTML uses the active locale (`es` by default).
- [x] 2.3 Update `src/app/page.tsx` to render a server-side smoke-proof `<p>` using `getTranslations('common')` and key `preferences`; verify the home page renders the translated text for the default locale.

## 3. Documentation and verification

- [x] 3.1 Update `docs/architecture.md` and `docs/coding-conventions.md` to document the i18n location (`request.ts` + `messages/{locale}/{namespace}.json`), namespace composition in `request.ts`, and translation key convention (camelCase semantic keys, namespaces mounted by request config); verify the documented paths and rules match the implementation.
- [x] 3.2 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` and verify all pass.

## Workflow follow-up

- After review and approval: archive `phase-0-7-i18n`, mark Phase 0.7 done in `docs/implementation-roadmap.md`, and create commits.
- Verify the archived result and confirm no project code was changed during planning.
