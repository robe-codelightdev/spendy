# Proposal

## Why

Phase 1.4 completed the auth callback, but users still cannot sign in through the UI, reach a protected application area, or sign out. This is also the first change that introduces user-facing UI, so it is the right moment to establish the design foundations (tokens, fonts, and layouts) and a scalable route structure before adding feature screens.

## What Changes

- Add a centralized route module whose exported functions return internal application paths, covering `/` (public welcome), `/auth/login`, `/auth/callback`, and `/dashboard`, with query-parameter support and room for dynamic segments.
- **BREAKING**: Auth callback failures redirect to `/auth/login` instead of `/login`, and successful login/callback defaults to `/dashboard` instead of `/`.
- Add the `auth` i18n namespace (Spanish and English) with login, protected dashboard placeholder, logout, and callback-error messages.
- Add a mobile-first login page at `/auth/login` with a Zod schema, Server Action, field/error feedback, and safe `next` handling.
- Add a protected route group at `(protected)` with a server-verified guard, a reusable authenticated-user helper for pages/actions, a minimal protected shell, a dashboard placeholder at `/dashboard`, and a logout action/control.
- Extend the existing proxy/session-refresh flow to forward the current request pathname as internal request metadata (`x-pathname`) for server guards, while keeping the proxy free of auth decisions and redirects.
- Keep `/` publicly accessible; verified authenticated visitors on `/` or `/auth/login` are redirected to `/dashboard`.
- Add the initial UI foundation: semantic design tokens, the application font, an auth layout shell, and a minimal protected layout shell (shared UI components are introduced only as needed).
- Update project documentation and the auth specification to reflect the new routes, guard flow, proxy metadata forwarding, and route-helper convention.

## Capabilities

### New Capabilities

- `app-routing`: canonical internal route paths exposed as route functions, including query-string encoding, dynamic-segment support, and a single source of truth for public, auth, and protected URLs.
- `protected-shell`: server-verified protected route group guard, reusable authenticated-user guard helper, protected dashboard landing placeholder, logout control, authenticated/public route transitions, and proxy pathname metadata forwarding without authorization decisions.

### Modified Capabilities

- `auth`: login page and login Server Action behavior, logout UI flow, and updated auth callback redirect targets (`/auth/login` for failures, `/dashboard` as the default success destination).

## Impact

- Affected code: `src/app/` route groups and layouts, `src/features/auth/` presentation (schemas, actions, form, guard helper), `src/shared/presentation/routes.ts`, `src/shared/infrastructure/i18n/`, `src/proxy.ts`, and `src/shared/infrastructure/supabase/update-session.ts`.
- Affected tests: auth presentation/schema/action tests, protected guard and callback route tests, proxy/session-refresh tests, and route helper tests.
- Affected documentation/specs: `docs/architecture.md`, `docs/pwa-security.md`, `docs/implementation-roadmap.md`, `docs/coding-conventions.md`, and the `auth` capability spec.
- No database schema, RLS, auth use case, or auth gateway behavior changes.
