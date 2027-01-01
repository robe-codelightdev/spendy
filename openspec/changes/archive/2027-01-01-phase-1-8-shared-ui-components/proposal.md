# Proposal

## Why

The auth pages already repeat full Tailwind class strings for primary and secondary actions, card surfaces, icon headers, and inline links. As more screens are added, those copies will drift visually and make accessibility or design-token changes expensive. Phase 1.8 introduces reusable presentational UI primitives with style presets and explicit override support before the protected app grows further.

## What Changes

- Add shared UI primitives under `src/shared/presentation/components/`:
  - `Button`: standardizes base layout, focus, disabled, and transition styles with `primary`, `secondary`, and `active` presets, `sm`/`md` sizes, full-width support, and rendering as either a native button or a Next.js link when `href` is provided.
  - `Card`: standardizes the elevated surface-container card frame.
  - `TextLink`: standardizes inline primary and muted text links.
- Make every primitive presentational and translation-agnostic: children, labels, icons, and accessible names stay caller-provided, native attributes are forwarded, and callers can override styles through `className` with deterministic Tailwind conflict resolution.
- Add auth-specific composites where the layout is auth-owned (`AuthCard` and `AuthHeader`) and refactor the login, recover, reset-password, logout, and public welcome surfaces to compose the shared primitives without changing behavior, routes, validation, or copy.
- Add the `tailwind-merge` dependency to support reliable caller style overrides over preset defaults.
- Add unit tests for the button preset/override resolver, update architecture documentation, and add Phase 1.8 to the implementation roadmap.

## Capabilities

### New Capabilities

- `shared-ui`: Reusable presentational UI primitives with standardized presets, native attribute passthrough, accessible semantics, caller style overrides, and shared adoption across auth surfaces.

### Modified Capabilities

None.

## Impact

- **Code:** New shared components under `src/shared/presentation/components/` and auth composites under `src/features/auth/presentation/`; refactors in `login-form.tsx`, `recover-form.tsx`, `reset-password-form.tsx`, `logout-form.tsx`, auth pages, and `src/app/page.tsx`.
- **Dependencies:** Adds `tailwind-merge` to runtime dependencies.
- **Testing and documentation:** New unit tests for preset class resolution; updates to `docs/architecture.md` and `docs/implementation-roadmap.md`.
- **Unchanged:** Routes, Server Actions, Zod schemas, use cases, auth gateway, i18n catalogs, database schema, RLS, PWA/Service Worker behavior, and existing component APIs (`TextField`, `PasswordField`, `FormMessage`).
- **Out of scope:** Full design-system rollout, icon system, navigation/chip/form-control primitives beyond what auth repeats, theme changes, and new component-testing tooling.
