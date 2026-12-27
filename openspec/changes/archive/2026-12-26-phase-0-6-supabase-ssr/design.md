# Design

## Context

See `proposal.md` for motivation and `specs/supabase-ssr/spec.md` for behavior requirements. The project already depends on `@supabase/ssr` 0.12.7 and `@supabase/supabase-js` 2.121.0, and `.env.example` documents `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. It runs Next.js 16.5 with `cacheComponents: true`, where `middleware` is now `proxy` and `cookies()` is async. Only a Drizzle database client exists today; there is no Supabase client wiring or active OpenSpec change.

## Goals / Non-Goals

**Goals:**

- Provide browser, server, and proxy request-scoped Supabase Auth clients following the current `@supabase/ssr` `getAll`/`setAll` contract.
- Trigger token refresh in the proxy before responses are committed and propagate refreshed cookies plus no-store cache headers.
- Fail fast with actionable errors when public Supabase environment variables are missing.
- Keep the infrastructure free of authentication policy so Phase 1 can add guards and redirects cleanly.

**Non-Goals:**

- Auth use cases, `SupabaseAuthGateway`, login/recover/logout/callback routes, redirects, or session-based access control.
- Typed Supabase database generics or using Supabase as a query client instead of Drizzle.
- Service worker caching and PWA integration.
- `next-intl` setup and feature slices.

## Decisions

- **Proxy instead of middleware**: Next.js 16 renamed middleware to proxy, so the integration lives in `src/proxy.ts` exporting `proxy(request: NextRequest)` and a `config.matcher`. The matcher excludes `_next/static`, `_next/image`, `favicon.ico`, and common static image extensions while covering application routes. Documentation will use "proxy" terminology and note the former middleware name where context helps.
- **Folder and file layout**:
  - `src/shared/infrastructure/supabase/config.ts`: `getSupabasePublicConfig()` returns `{ url, publishableKey }`.
  - `src/shared/infrastructure/supabase/browser-client.ts`: `createSupabaseBrowserClient()`.
  - `src/shared/infrastructure/supabase/server-client.ts`: `createSupabaseServerClient()`.
  - `src/shared/infrastructure/supabase/update-session.ts`: `updateSupabaseSession(request)`.
  - `src/proxy.ts`: delegates to `updateSupabaseSession` and exports the matcher.
  - This follows the existing kebab-case filenames and explicit imports, with no barrel files.
- **Environment access**: `config.ts` reads `process.env.NEXT_PUBLIC_SUPABASE_URL` and `process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using literal static property access so Next.js inlines them into browser bundles. If either value is missing or blank, it throws an `Error` whose message names the missing variable(s). A shared config helper avoids duplicating validation across clients; no caching of config is added so tests can control the environment.
- **Browser client**: wraps `createBrowserClient` from `@supabase/ssr` with the validated public config and lets the library manage cookie persistence and its default browser singleton behavior. No custom cookie methods are needed in browser code.
- **Server client**: `createSupabaseServerClient()` awaits `cookies()` from `next/headers` and passes `getAll`/`setAll` to `createServerClient`. `getAll` returns `cookieStore.getAll()`. `setAll` iterates cookies and calls `cookieStore.set(name, value, options)` inside `try/catch`; writes throw during Server Component rendering and are intentionally ignored because the proxy owns refresh. The `headers` argument is not applied there because the Next cookie store cannot set arbitrary response headers from pages/components; the proxy is the response header boundary.
- **Proxy session refresh**: `updateSupabaseSession(request)` creates a fresh `createServerClient` per request with `getAll` reading `request.cookies.getAll()` and `setAll` updating `request.cookies` with the new cookie values, creating a fresh `NextResponse.next({ request })`, setting response cookies with their options, and merging the `headers` argument (`Cache-Control`, `Expires`, `Pragma`) into the response. It then awaits `supabase.auth.getClaims()` immediately after creating the client to trigger lazy initialization and token refresh before returning the response. `getClaims()` is used to trigger refresh per `@supabase/ssr` guidance; authenticated identity checks in Phase 1 continue to use `auth.getUser()` on the server per `docs/pwa-security.md`.
- **No auth policy in proxy**: the proxy returns the pass-through response regardless of session presence and never redirects. This keeps Phase 0.6 infrastructure-only and leaves route protection to the Phase 1 guard.
- **Cache Components**: reading cookies during server rendering opts routes into dynamic rendering; session reads must not be wrapped in shared caches. No caching layer is introduced here, and documentation notes the rule for Phase 1.
- **Testing**: mirrored Vitest suites under `tests/unit/shared/infrastructure/supabase/` mock `@supabase/ssr` and `next/headers` as needed to cover missing/valid configuration errors, browser and server factory wiring, server `setAll` tolerance of read-only cookies, and proxy propagation of cookies/headers without redirects. Proxy matcher behavior is verified by inspection/config assertions rather than running Next runtime.

## Risks / Trade-offs

- [Server Component session refresh happens in proxy and can lag in edge cases] -> The server client tolerates read-only cookies silently and the proxy refreshes on navigations; Phase 1 guard checks identity with `getUser()`.
- [Missing public env variables fail at runtime rather than build] -> Validation produces explicit errors naming the variable, and `.env.example` already documents both values.
- [Proxy runs on many routes and adds a Supabase call] -> The matcher excludes static assets and internals, and `getClaims()` avoids unnecessary work when no session exists.
- [`cacheComponents` can surface cookies() usage during prerendering] -> Session access remains request-scoped; docs warn against caching session reads, and Phase 1 verifies dynamic route behavior.
- [Proxy refresh does not protect routes by itself] -> Explicitly documented as non-goal; Phase 1 adds `(protected)` layout guard with `getUser()`.

## Migration Plan

Additive source, test, and documentation changes only. No database migration, dependency change, or environment variable addition. Rollback removes `src/shared/infrastructure/supabase/`, `src/proxy.ts`, and their tests, and reverts the documentation edits. Existing Drizzle and feature code are unaffected.
