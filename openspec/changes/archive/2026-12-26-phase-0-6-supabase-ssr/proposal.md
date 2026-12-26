# Proposal

## Why

The roadmap requires Supabase SSR clients before authentication work begins in Phase 1, but the project only has a Drizzle database client and no way for browser or server code to share a Supabase Auth session. Phase 0.6 adds request-scoped SSR clients and refreshes auth cookies in the Next.js proxy so later auth and feature slices start from a correct session model.

## What Changes

- Add shared Supabase infrastructure under `src/shared/infrastructure/supabase/`:
  - Public environment configuration helper reading `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and failing with a clear error naming missing variables.
  - Browser client factory backed by `@supabase/ssr` `createBrowserClient`.
  - Server client factory backed by `@supabase/ssr` `createServerClient` and the async Next.js `cookies()` store, intended to be created per request.
  - Session refresh helper that creates a proxy-side Supabase client, triggers token refresh, and propagates refreshed cookies and cache headers.
- Add `src/proxy.ts` (the Next.js 16 replacement for middleware) to run the session refresh helper on application routes while excluding Next.js internals and static assets. The proxy performs no redirects and makes no authentication or authorization decisions.
- Add unit tests covering environment validation, cookie wiring, and proxy cookie/header propagation.
- Update documentation to use proxy terminology and describe the SSR client and session refresh behavior.

Out of scope: auth feature slice, login/recover/callback routes, auth guard redirects in `(protected)/layout.tsx`, `SupabaseAuthGateway`, profile creation, and any database or RLS changes.

## Capabilities

### New Capabilities

- `supabase-ssr`: Supabase browser/server clients, public configuration validation, and proxy session refresh behavior.

### Modified Capabilities

- (none)

## Impact

- New source files: `src/shared/infrastructure/supabase/config.ts`, `browser-client.ts`, `server-client.ts`, `update-session.ts`, and `src/proxy.ts`.
- New mirrored unit tests under `tests/unit/shared/infrastructure/supabase/`.
- Updated documentation: `docs/architecture.md`, `docs/pwa-security.md`, and the Phase 0.6 entry in `docs/implementation-roadmap.md`.
- Dependencies: existing `@supabase/ssr`, `@supabase/supabase-js`, and Next.js packages; no new dependencies.
- Environment: uses existing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` variables; `.env.example` is unchanged.
