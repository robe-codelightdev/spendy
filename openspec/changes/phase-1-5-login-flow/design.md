# Design

## Context

See `proposal.md` for motivation. Current state that shapes the design:

- Phase 1.1-1.4 already provide the auth domain, use cases, `createAuthContainer()`, Supabase gateway, profile provisioner, public callback error codes, safe redirect helper, and `GET /auth/callback`.
- `src/proxy.ts` delegates to `updateSupabaseSession()`, which refreshes Supabase cookies via `getClaims()` and performs no auth decisions or redirects.
- `src/app/page.tsx` is currently a public placeholder. There are no route groups, layouts, login UI, protected routes, or auth messages beyond the `common` namespace.
- `next.config.ts` enables `cacheComponents`, which treats session/cookie/header reads as runtime data and impacts how blocking server guards are implemented.
- The design prototype's login screen uses a dark palette, Plus Jakarta Sans, and a card-based auth shell.

## Goals / Non-Goals

**Goals:**

- Establish one canonical route contract (callable route builders) for public, auth, and protected paths.
- Introduce UI foundation scoped to this change: semantic tokens, application font, auth layout shell, minimal protected layout shell.
- Provide a mobile-first login flow using a Zod schema, Server Action, and auth container use cases.
- Provide centralized protected access control plus a reusable server-side authenticated-user helper for future pages/actions.
- Forward request path metadata from the proxy to server guards without moving authorization decisions into the proxy.
- Keep all new behavior covered by unit tests and reflected in project documentation and specs.

**Non-Goals:**

- Password recovery and reset-password screens (Phase 1.6); no `/auth/recover` link or page is added yet.
- Full design system, shared component library, theme switcher, or light-mode implementation.
- Data authorization for future domain data beyond the reusable helper pattern and existing RLS.
- Changes to auth use cases, gateway, container wiring, database schema, or RLS.

## Decisions

### 1. Route contract as callable builders

Create `src/shared/presentation/routes.ts` as a pure shared module (no Next.js or server-only imports) exporting a `routes` object whose leaf values are functions returning relative paths:

- `routes.home()` -> `/`
- `routes.auth.login({ error?, next? })` -> `/auth/login` plus encoded query parameters
- `routes.auth.callback({ code?, next? })` -> `/auth/callback` plus encoded query parameters
- `routes.dashboard()` -> `/dashboard`

A private query helper builds query strings with `URLSearchParams`, omitting `undefined` and empty strings. Future dynamic routes get explicit typed functions that encode each segment with `encodeURIComponent` (for example a budget period builder); no generic template-string builder is introduced.

Alternatives considered: static string constants plus separate builders (rejected because converting a static path to parameterized becomes a breaking call-site change), or a generic `buildRoute(pattern, params)` helper (rejected for weak typing and harder discoverability). Next.js still requires literal folder/file paths for route discovery; only code references use the route functions.

Existing code is updated to use the route contract:

- Callback route login/failure target and default success destination.
- `resolveSafeRedirectPath` default fallback becomes the dashboard route (callers may still pass a fallback).
- Guard/login/logout actions and links.

### 2. App structure and route groups

```text
src/app/
  layout.tsx                 root: html/body, font, NextIntlClientProvider, metadata
  page.tsx                   / public welcome; verified authenticated visitors -> /dashboard
  globals.css                semantic design tokens
  auth/
    layout.tsx               auth shell (centered, mobile-first)
    login/page.tsx           /auth/login
    callback/route.ts        /auth/callback (route handler; unaffected by auth layout)
  (protected)/
    layout.tsx               guard + minimal protected shell
    dashboard/page.tsx       /dashboard placeholder + logout control
```

`auth/layout.tsx` wraps auth pages (`login`, and later `recover`/`reset-password`), not route handlers. `(protected)/layout.tsx` wraps all protected pages so new routes inherit the guard and shell by being placed in the group.

### 3. Auth guard split: layout gate + reusable helper

- `(protected)/layout.tsx` performs the centralized route-level guard. It uses the reusable helper, derives `next` from request path metadata, and redirects unauthenticated or failed lookups to `/auth/login` (fail closed).
- Create `src/features/auth/presentation/require-authenticated-user.ts` (or equivalent) backed by `createAuthContainer()` and `GetAuthenticatedUserUseCase`. The underlying verification is wrapped in React `cache()` so layout and page consumers in the same render pass reuse one lookup. Render consumers redirect to the login route with a validated `next`; mutation consumers that must not proceed when unauthenticated either receive the typed failure/redirect behavior from the helper so privileged work never runs. Future pages/actions call the helper instead of duplicating checks.
- The helper does not replace data-level authorization: future data access remains responsible for using the verified user id and RLS.
- `/` and `/auth/login` check for an authenticated user and redirect verified users to `/dashboard`; on absent session or failed lookup they render their public content (login page remains usable when verification errors).

Alternatives considered: guarding only in the proxy (rejected: optimistic, project guardrail forbids auth redirects in proxy, and not a data boundary), guarding each page by hand (rejected: repetitive and easy to miss), and layout-only guard (rejected because layouts do not re-render on every client navigation and do not cover Server Actions/Route Handlers).

### 4. Path metadata forwarding (`x-pathname`)

App Router layouts cannot read the raw request or pathname. `src/proxy.ts` sees `request.nextUrl`, so it sets an internal request header `x-pathname` to `pathname + search` on every matched request, overwriting any client-supplied value. `updateSupabaseSession` must preserve this header in every `NextResponse.next(...)` response, including the paths that rewrite cookies during session refresh.

The guarded layout reads `await headers()` for `x-pathname`, validates it with `resolveSafeRedirectPath`, and builds the login redirect with `routes.auth.login({ next })`. If the header is missing or invalid, no `next` is included. The proxy remains free of authorization decisions and redirects.

Implementation note: the current `updateSupabaseSession` mutates `request.cookies` and calls `NextResponse.next({ request })`. The pathname header must be applied to the request headers used by those calls so refreshed cookies and the header are both forwarded. Tests cover both session-refresh and no-refresh paths and verify overwriting a client-supplied header.

Constraints: header is internal, not forwarded to clients; values are validated again before redirect use; no sensitive data is stored in it.

Alternative considered: reading `Referer` or a client-side `usePathname` to build `next` (rejected: `Referer` is unreliable on direct loads/navigations, and client-side redirect flashes content and is not a server guard).

### 5. Login flow and error handling

- Login route `/auth/login` server page reads async `searchParams` (`error`, `next`) and checks current auth state (redirect to dashboard when verified). It resolves callback error codes with `parseAuthCallbackErrorCode` from the existing presentation layer and passes localized copy/state to the form.
- The form is mobile-first and follows the prototype structure (brand header, email/password fields, full-width primary submit). A forgot-password link is omitted until Phase 1.6 provides `/auth/recover`.
- `login.schema.ts` defines the Zod schema: trimmed valid email (max length) and non-empty password (max length to bound input). Invalid submissions return field-level errors without calling the sign-in use case.
- `auth.actions.ts` (or feature-prefixed actions file following conventions) exports a `useActionState`-compatible `loginAction`. It validates with Zod, calls `createAuthContainer()` and `loginWithPasswordUseCase`, maps typed failures to safe localized messages (`AuthenticationFailedError` -> generic invalid credentials; provisioning failures -> setup failure; gateway/unexpected -> generic), and redirects to validated `next` or `/dashboard` on success. It never logs passwords or raw credentials; unexpected failures may be observed with error metadata only.
- Logout is a `useActionState`-compatible action that calls `logoutUseCase`; success redirects to `/auth/login`, failure returns a safe localized error state rendered by a small client logout form on the dashboard.

Alternatives considered: client-side Supabase sign-in (rejected: bypasses use cases/container architecture and exposes more auth flow to the client), storing `next` only client-side (rejected: action must validate `next` server-side anyway).

### 6. UI foundation without premature abstraction

- `src/app/layout.tsx` switches to Plus Jakarta Sans via `next/font/google`, updates metadata to Spendy, and keeps `NextIntlClientProvider`.
- `src/app/globals.css` defines semantic tokens from the prototype palette (surface/surface-container/on-surface/primary/on-primary/outline-variant/error/etc.) and radii. Tokens are semantic so light-mode values can be added when the profile theme feature lands; no theme switcher now.
- `auth/layout.tsx` provides the centered auth shell; `(protected)/layout.tsx` provides a minimal full-height app shell to be completed with the first protected screen.
- No shared `Button`/`Input`/`Card` components yet; form controls live in the login form until reuse appears.

Alternatives considered: full design-system extraction now (rejected as scope creep) and keeping Geist/default white styles (rejected because this is the first UI feature and would require immediate rework).

### 7. i18n namespace

Add `messages/es/auth.json` and `messages/en/auth.json` with semantic camelCase keys for login labels/validation/errors, callback error codes plus generic fallback, dashboard placeholder, logout control/error. Mount `auth` in `request.ts` and extend the `next-intl` message type declaration in `i18n.d.ts`. No locale routing changes.

### 8. Cache Components compatibility

With `cacheComponents: true`, session/header reads in `/`, `/auth/login`, and `(protected)/layout` are runtime data. For this change, opt those segments out of instant-navigation validation with `export const instant = false` so the guard can block and redirect on the server, matching the documented migration path. Future work can adopt Suspense/private-cache streaming patterns; the redirects and guard behavior stay the same. Build and tests must verify no prerender/runtime-data errors.

### 9. Testing and documentation

- Unit tests: route builders (static paths, query encoding/omission, dynamic segment encoding), safe redirect default, callback route redirect destinations, login schema and action error mapping/redirect, logout action success/failure, guard helper behavior, proxy/update-session `x-pathname` forwarding and overwrite, callback error-code parsing usage.
- Documentation updates as part of this change: `docs/architecture.md` (route groups, route module, guard/helper, proxy metadata), `docs/pwa-security.md` (proxy still no auth decisions; helper/data verification rule), `docs/implementation-roadmap.md` (final 1.5 scope/routes), `docs/coding-conventions.md` (route builder convention).

## Risks / Trade-offs

- `cacheComponents` may require additional Suspense boundaries or different placement of runtime reads -> mitigation: use `instant = false` on affected segments for 1.5 and verify with build/tests; revisit streaming later.
- Layout guards do not rerun on every client navigation -> mitigation: reusable helper for pages/actions/data access plus RLS; documented in security docs.
- `x-pathname` ordering with cookie refresh in `updateSupabaseSession` could drop refreshed cookies or the header -> mitigation: apply header to the request used for every `NextResponse.next`, with tests for both paths.
- Client spoofing of `x-pathname` or `next` -> mitigation: proxy always overwrites header; guard/action validate with `resolveSafeRedirectPath` and reject unsafe values.
- Prototype uses dark visuals while the provisioned profile default theme is `light` -> mitigation: semantic tokens with prototype dark values for this UI foundation; theme resolution is deferred to the profile phase.
- `/` becomes request-time dynamic because it checks auth for redirect -> accepted trade-off for authenticated redirect behavior; unauthenticated content remains public and fail-open on lookup errors.
- Changing default post-auth destination from `/` to `/dashboard` and auth URLs from `/login` to `/auth/login` affects existing tests/docs -> mitigation: update callback tests, specs, and docs within the same change; no database migration or feature flag needed.

## Migration Plan

This is a pre-release codebase; no user-facing migration is required. Implementation order:

1. Route contract + tests; update callback route, safe redirect fallback, and callback tests.
2. i18n `auth` catalogs/types and UI foundation (tokens/fonts/layouts).
3. Proxy `x-pathname` forwarding + tests.
4. Auth helper, protected layout guard, dashboard placeholder, `/` welcome and login auth-redirect checks.
5. Login/logout schemas, actions, forms, and tests.
6. Documentation and spec updates; run lint, typecheck, unit tests, and build verification.

Rollback: revert the change; no persisted schema/data changes are introduced.
