# PWA & Security Guardrails

- **Service Worker (`@serwist/next`):** Precache static assets only. Enforce `NetworkOnly` for `/api/**`, Supabase URLs, and requests containing `Next-Action` headers. Never cache dynamic financial data in Service Worker storage.
- **Auth Verification:** Always verify user identity on the server using `supabase.auth.getUser()` (never trust `getSession()` alone on the server, and never rely on cookie presence alone).
- **Supabase Session Refresh & Path Metadata (Proxy):** `src/proxy.ts` delegates to `updateSupabaseSession` to refresh auth cookies before responses are committed and forwards internal request metadata (`x-pathname` = pathname + search) for server guards, overwriting any client-supplied value. The proxy performs no auth redirects or authorization decisions; route protection belongs in server guards using verified `supabase.auth.getUser()` through `createAuthContainer().getAuthenticatedUserUseCase`.
- **Protected Route Guard & Layered Verification:** `src/app/(protected)/layout.tsx` fails closed and redirects unauthenticated requests to `/auth/login`, including a validated safe `next` path when available. The reusable `requireAuthenticatedUser` / `getOptionalAuthenticatedUser` helpers are backed by the server-verified lookup and memoized per render. Layouts do not re-render on client-side navigation and do not cover Server Actions or Route Handlers, so every protected page, Server Action, and future data access MUST verify with these helpers and enforce RLS. Public entry routes `/` and `/auth/login` fail open for unauthenticated visitors or lookup errors and redirect only verified users to `/dashboard`.
- **Safe Redirects:** `next` query parameters and `x-pathname` values MUST be validated with `resolveSafeInternalPath` / `resolveSafeRedirectPath` before redirecting. The default fallback is `/dashboard`; unsafe, external, protocol-relative, backslash-containing, control-character, or `/auth/callback` self-referential values are rejected.
- **Password Recovery Configuration & Session Guard:** `APP_URL` MUST be a validated absolute `http(s)` origin without credentials, path, query, or hash; recovery requests build the Supabase redirect target from it as `<APP_URL>/auth/callback?next=/auth/reset-password`. Supabase Auth Redirect URLs MUST allow that callback path and its `next` query parameter. `/auth/reset-password` verifies the session with the reusable helper and the reset Server Action fails closed for missing sessions; recovery requests and password updates MUST NOT log emails, passwords, or recovery links.
- **Server Components & Cookies:** Supabase server client cookie writes are read-only in Server Components and must be tolerated; the proxy owns session refresh. With `cacheComponents` enabled, do not cache session reads in shared caches; guards use `instant = false` for blocking server redirects until streaming patterns are adopted.
- **Supabase Storage (`avatars`):** Restrict uploads via RLS policy to `avatars/{auth.uid()}/*`.

## Related Documentation

- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
- [Architecture & folder structure](architecture.md)
