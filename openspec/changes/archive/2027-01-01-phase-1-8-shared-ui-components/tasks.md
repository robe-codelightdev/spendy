# Tasks

## 1. Dependency and button style resolver

- [x] 1.1 Add a Tailwind v4-compatible `tailwind-merge` dependency to `package.json` and update the lockfile; verify installation succeeds and the import resolves in TypeScript.
- [x] 1.2 Create `src/shared/presentation/components/button-variants.ts` exporting `ButtonVariant`, `ButtonSize`, and `buttonClassName` with base styles, `primary`/`secondary`/`active` presets, `sm`/`md` sizes, optional full-width styling, and `twMerge` applied last; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 1.3 Add `tests/unit/shared/presentation/components/button-variants.test.ts` covering base classes, each preset, each size, full-width, non-conflicting caller extension, and conflicting caller override replacement for background, border, and hover utilities; verify `pnpm test:unit` passes.
- [x] 1.4 Update `docs/implementation-roadmap.md` to add Phase 1.8 after Phase 1.7 with the suggested change name `phase-1-8-shared-ui-components` and scope bullets for shared UI primitives, auth adoption, and verification; verify no existing phase references are broken.

## 2. Shared UI primitives

- [x] 2.1 Create `src/shared/presentation/components/button.tsx` exporting `Button` that renders a native button by default (`type="button"` unless overridden) or a Next.js link when `href` is provided, applies `buttonClassName`, forwards native attributes and content, and stays usable from server and client components without a `"use client"` directive; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 2.2 Create `src/shared/presentation/components/card.tsx` exporting `Card` with the standard surface-container card frame, optional `as` prop (`div`, `section`, `article`), forwarded native attributes, and `twMerge`-based caller class overrides; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 2.3 Create `src/shared/presentation/components/text-link.tsx` exporting `TextLink` wrapping Next.js `Link` with `primary` and `muted` tones, shared focus/inline-flex styles, forwarded anchor/accessibility attributes, icon-capable children, and `twMerge`-based overrides; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 2.4 Document the shared button, card, and text link primitives and their preset/override conventions in `docs/architecture.md`; verify the documented file paths and exports match the implementation.

## 3. Auth composites and surface refactor

- [x] 3.1 Create `src/features/auth/presentation/auth-card.tsx` exporting `AuthCard` that composes `Card as="section"` with `w-full max-w-md`, a caller-provided translated `aria-label`, and forwarded children/classes; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.2 Create `src/features/auth/presentation/auth-header.tsx` exporting `AuthHeader` with primary/error icon-circle tones, an `aria-hidden` icon wrapper, semantic heading title, and optional description; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.3 Refactor `src/app/auth/login/page.tsx`, `src/app/auth/recover/page.tsx`, and `src/app/auth/reset-password/page.tsx` to compose `AuthCard`, `AuthHeader` where applicable, button-styled links, and text links without changing copy, layout, or accessibility labels; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.4 Refactor `src/features/auth/presentation/login-form.tsx`, `recover-form.tsx`, and `reset-password-form.tsx` to use the shared `Button` for primary submit actions and recovery CTA, and `TextLink` for inline links while preserving validation, pending labels, disabled states, and error feedback; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.5 Refactor `src/features/auth/presentation/logout-form.tsx` to use the secondary `Button` preset with `sm:w-auto` and danger hover overrides, and `src/app/page.tsx` to use the primary `Button` as a link; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.6 Update `docs/architecture.md` to document the auth card/header composites and which auth surfaces compose them; verify the documented behavior matches the refactored pages and forms.
- [x] 3.7 Search the refactored auth pages/forms and public welcome page for remaining duplicated preset button, card, and inline-link class strings and remove any missed inline duplicates; verify only intentional overrides remain.

## 4. Integration verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all pass.
- [x] 4.2 Manually verify `/`, `/auth/login`, `/auth/recover`, `/auth/reset-password` (valid and expired states), and `/dashboard` logout in `es` and `en`: confirm visual parity, keyboard focus rings, pending/disabled labels, error/status feedback, and preserved navigation targets.
- [x] 4.3 Review the final diff to confirm only the Tailwind merge dependency, shared UI/auth composite files, auth/welcome refactors, tests, and architecture/roadmap docs changed, with no route, action, schema, use-case, auth-gateway, i18n, database, or service-worker modifications.

## Workflow follow-up

- Archive the change after review and confirm the roadmap reflects Phase 1.8 as complete.
