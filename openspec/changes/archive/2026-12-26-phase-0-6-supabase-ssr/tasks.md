# Tasks

## 1. Public Supabase Configuration

- [x] 1.1 Add `src/shared/infrastructure/supabase/config.ts` with `getSupabasePublicConfig()` reading `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` through literal `process.env` access and throwing an error naming missing or blank variables; verify with `tests/unit/shared/infrastructure/supabase/config.test.ts` covering valid configuration and missing/blank variable errors
- [x] 1.2 Confirm `.env.example` documents both public variables and verify no environment variables, dependencies, or scripts need changes

## 2. Browser and Server Clients

- [x] 2.1 Add `src/shared/infrastructure/supabase/browser-client.ts` exporting `createSupabaseBrowserClient()` that calls `createBrowserClient` with validated public config; verify with `tests/unit/shared/infrastructure/supabase/browser-client.test.ts` mocking `@supabase/ssr` and asserting URL/key forwarding and missing-config failure
- [x] 2.2 Add `src/shared/infrastructure/supabase/server-client.ts` exporting async `createSupabaseServerClient()` using `await cookies()` with `getAll`/`setAll` and silently tolerating read-only cookie writes; verify with `tests/unit/shared/infrastructure/supabase/server-client.test.ts` covering cookie reads, mutable cookie writes, read-only tolerance, and missing-config failure

## 3. Proxy Session Refresh

- [x] 3.1 Add `src/shared/infrastructure/supabase/update-session.ts` exporting `updateSupabaseSession(request)` that creates a request-scoped Supabase server client, awaits `auth.getClaims()`, propagates refreshed cookies and cache-control headers, and returns a pass-through response without redirects; verify with `tests/unit/shared/infrastructure/supabase/update-session.test.ts` asserting cookie/header propagation and pass-through behavior
- [x] 3.2 Add `src/proxy.ts` exporting `proxy(request)` delegating to `updateSupabaseSession` and a `config.matcher` excluding `_next/static`, `_next/image`, `favicon.ico`, and static image assets; verify `pnpm typecheck` and inspect the matcher against the documented exclusions
- [x] 3.3 Update `docs/architecture.md`, `docs/pwa-security.md`, and the Phase 0.6 entry in `docs/implementation-roadmap.md` to use proxy terminology, list the Supabase SSR client files and session refresh responsibility, note the read-only Server Component cookie behavior and `cacheComponents` dynamic rendering rule, and keep Phase 0.6 incomplete until archive; verify documented paths and terminology match the implemented files

## 4. Integration Checks

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all pass with the new Supabase SSR suites green
- [x] 4.2 Review `git status` and the diff to confirm only the intended Supabase SSR source, proxy, tests, and documentation files changed, with no dependency, database, or `.env` modifications

## Workflow follow-up

- After review and approval: sync the `supabase-ssr` spec, archive `phase-0-6-supabase-ssr`, mark Phase 0.6 done in `docs/implementation-roadmap.md`, and create commits.
