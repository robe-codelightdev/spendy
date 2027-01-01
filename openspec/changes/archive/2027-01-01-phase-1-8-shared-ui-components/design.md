# Design

## Context

See `proposal.md` for motivation. The auth surfaces currently duplicate Tailwind utility strings:

- Primary button and CTA-link styling in `login-form.tsx`, `recover-form.tsx`, `reset-password-form.tsx`, `reset-password/page.tsx`, and `src/app/page.tsx`.
- Secondary action styling in `logout-form.tsx`.
- Auth card markup in `login/page.tsx`, `recover/page.tsx`, and both states of `reset-password/page.tsx`.
- Icon/title/description headers in `recover/page.tsx` and both reset-password states.
- Inline links in `login-form.tsx`, `recover/page.tsx`, and the reset-password expired state.

Phase 1.6 established the shared component folder `src/shared/presentation/components/` and the presentational, translation-agnostic convention. The project uses Tailwind v4 with semantic tokens in `src/app/globals.css`. Tailwind utility conflicts are resolved by generated stylesheet order rather than the order of classes in a `className` string, so naive string concatenation cannot guarantee that caller overrides win. The test suite runs in a `node` environment on `.ts` files only, so component rendering tests are not available without adding a DOM test stack.

## Goals / Non-Goals

**Goals:**

- Provide reusable UI primitives for the patterns actually repeated today, starting with a preset-based button that is easy to extend and override.
- Make caller overrides deterministic and explicit while keeping default styling consistent across the app.
- Preserve exact auth behavior, visual design, accessibility, and translation ownership during the refactor.
- Keep the component API small enough to evolve as future protected screens introduce navigation, chips, and forms.

**Non-Goals:**

- A complete design system or primitives that auth does not need yet (selects, checkboxes, chips, navigation shells, tooltips, modals).
- Changing the visual design, semantic color tokens, or dark theme.
- Adding DOM/component test dependencies or a Storybook-style tooling layer.
- Moving feature copy into shared components or changing i18n catalogs.

## Decisions

### 1. Component file layout and ownership

Shared primitives live in `src/shared/presentation/components/`:

- `button-variants.ts`: pure TypeScript module exporting `ButtonVariant` (`primary | secondary | active`), `ButtonSize` (`sm | md`), and `buttonClassName(...)`. Keeping preset resolution in `.ts` makes it testable in the existing Vitest `node` setup and keeps the JSX component thin.
- `button.tsx`: `Button` renders a native `<button>` by default (`type="button"` unless overridden) or a Next.js `Link` when `href` is provided, applying `buttonClassName`. It has no hooks and no `"use client"` directive, so it can be composed by both server pages and client forms.
- `card.tsx`: `Card` renders the elevated surface container style (`rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8`) with an optional `as` prop (`div` default, `section`, `article`) and forwards native attributes.
- `text-link.tsx`: `TextLink` wraps Next.js `Link` with `primary` and `muted` tones, optional icon children, and native anchor/accessibility props.

Auth-specific layout composites live in the auth feature because they encode auth structure, not generic app primitives:

- `src/features/auth/presentation/auth-card.tsx`: `AuthCard` composes `Card as="section"` with `w-full max-w-md` and a caller-provided translated `aria-label`.
- `src/features/auth/presentation/auth-header.tsx`: `AuthHeader` composes the icon circle, semantic heading, and supporting description; it accepts a `tone` (`primary` or `error`) and wraps the icon in an `aria-hidden` container. Login keeps its centered brand header because it is a distinct layout not repeated by the other pages.

No barrel files are added; callers import concrete paths.

### 2. Button presets, sizes, and override API

- Base style: inline flex centered content, gap for icons, rounded-md, font-semibold, transition-colors, focus-visible ring using `primary`, and disabled cursor/opacity styles.
- `primary`: `bg-primary text-on-primary hover:bg-on-primary-container`, matching existing primary CTAs.
- `secondary`: `border border-outline-variant bg-surface-container text-on-surface hover:border-primary/50`, matching the neutral outlined action pattern. The logout button keeps its existing danger hover by overriding it through `className` (`hover:border-error hover:text-error`), proving the override mechanism.
- `active`: the prototype selected-state style (`bg-primary-container/50 text-primary border border-primary/25`) for future navigation, tabs, and filter chips. Semantics such as `aria-current` or `aria-pressed` remain caller responsibilities because the preset only controls visuals.
- `size`: `sm` uses compact auth-action spacing (`px-4 py-2 text-sm`); `md` defaults to the existing primary CTA spacing (`px-6 py-2.5 text-sm`). `fullWidth` adds `w-full`.
- Native attributes pass through: button props for `<button>`, anchor props for links. `disabled` applies only to native buttons; navigation targets are used only for links.
- Caller `className` is merged last through `tailwind-merge` in `buttonClassName`, so conflicting utilities win while unrelated extensions remain.

Alternatives considered: an `asChild` pattern without a new dependency (rejected for complex polymorphic typing and ref-forwarding behavior); rendering only `<button>` and exporting a separate class helper for links (rejected because two APIs make adoption easier to forget); accept more variants such as `ghost` or `danger` now (rejected as unused until future screens need them).

### 3. Deterministic class override merging

Add `tailwind-merge` as a runtime dependency and use `twMerge` in the shared primitives when composing base, preset, and caller classes. Tailwind v4 does not make class attribute order decide conflicts, so a plain template string can silently keep a preset utility such as `bg-primary` over a caller's `bg-error`.

Alternatives considered: a custom class-merging helper (rejected for maintenance and edge cases); `!important` prefixes (rejected for brittle overrides); variant-only styling with no `className` merge (rejected because the requirement is maximum customization while keeping presets).

### 4. Card and text link behavior

- `Card` standardizes the surface-container background, hairline outline border, radius, and auth padding. Callers add width constraints and layout through `className`; `Card` merges overrides through `twMerge` so padding or border changes are reliable.
- `TextLink` tones mirror current usages: `primary` uses `text-primary hover:underline`, while `muted` uses `text-on-surface-variant hover:text-on-surface` for back links. Both share inline-flex alignment, gap, font-semibold, transition, and focus-visible ring styles. Icons and translated text are passed as children.

### 5. Auth refactor scope and parity

- Replace primary submit buttons and primary CTA links with `Button` (`variant="primary"`, `fullWidth`).
- Replace logout's secondary action with `Button` (`variant="secondary"`, `size="sm"`, `fullWidth`, and danger hover overrides) while preserving its mobile full-width / `sm:w-auto` behavior.
- Replace centered auth card sections with `AuthCard` using the existing localized titles as `aria-label`; keep page-level layout and spacing unchanged.
- Use `AuthHeader` for the recover and reset-password states (active and expired/invalid), preserving icon choice, tone, title, and description copy.
- Use `TextLink` for the forgot-password link and both back-to-login links.
- Keep `TextField`, `PasswordField`, and `FormMessage` API and implementation untouched; their existing behavior is already shared and out of scope.
- Do not change any routes, actions, schemas, auth containers, redirects, or i18n files.

### 6. Testing and documentation

- Add unit tests for `buttonClassName`: base classes, each preset, sizes, full-width, non-conflicting extension preservation, and conflicting override replacement (for example background, border, and hover utilities).
- No new UI rendering test infrastructure. Verify with `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, and manual checks of `/`, `/auth/login`, `/auth/recover`, `/auth/reset-password` (valid and expired states), `/dashboard` logout, keyboard focus, pending states, and both locales.
- Document shared UI primitives and auth composites in `docs/architecture.md`, and add Phase 1.8 with suggested change name `phase-1-8-shared-ui-components` to `docs/implementation-roadmap.md`.

## Risks / Trade-offs

- [Visual regression from moving utility strings into presets] → Move the existing classes verbatim where possible, use overrides only for logout's danger hover, and manually verify every affected surface and state.
- [`tailwind-merge` fails to resolve a custom semantic utility conflict] → Cover conflicting preset/override pairs with unit tests; use explicit caller overrides only for intentional deviations.
- [Overrides erode visual consistency] → Keep overrides opt-in, document preset-first usage, and move repeated overrides into a preset only when a pattern is confirmed across screens.
- [Button link variant loses native button semantics] → Render `<button>` for actions and `Link` only for navigation targets; preserve `aria-current`/labels and keep selected state semantics caller-controlled.
- [Refactor changes auth behavior accidentally] → Keep Server Actions, validation, pending labels, disabled flags, and redirects unchanged; verify `/dashboard` logout wrapping and all auth forms.
- [New dependency adds supply-chain surface] → `tailwind-merge` is a small zero-dependency utility; pin a Tailwind v4-compatible major version in `package.json`.

## Migration Plan

1. Add `tailwind-merge` and the pure button variant resolver with unit tests.
2. Add `Button`, `Card`, and `TextLink` shared components.
3. Add `AuthCard` and `AuthHeader` auth composites.
4. Refactor auth forms/pages, logout, and public welcome CTA to compose the new components.
5. Update architecture documentation and roadmap, then run lint, typecheck, unit tests, and manual visual/accessibility verification.

Rollback removes the new components and tests, restores the inline utility strings in the affected auth surfaces, reverts documentation/roadmap updates, and removes `tailwind-merge`. No database, route, or persisted-data migration is involved.
