# PWA & Security Guardrails

- **Service Worker (`@serwist/next`):** Precache static assets only. Enforce `NetworkOnly` for `/api/**`, Supabase URLs, and requests containing `Next-Action` headers. Never cache dynamic financial data in Service Worker storage.
- **Auth Verification:** Always verify user identity on the server using `supabase.auth.getUser()` (never trust `getSession()` alone on the server).
- **Supabase Session Refresh (Proxy):** `src/proxy.ts` delegates to `updateSupabaseSession` to refresh auth cookies before responses are committed. The proxy performs no auth redirects or authorization decisions; route protection belongs in server guards (Phase 1) using `supabase.auth.getUser()`.
- **Server Components & Cookies:** Supabase server client cookie writes are read-only in Server Components and must be tolerated; the proxy owns session refresh. With `cacheComponents` enabled, do not cache session reads.
- **Supabase Storage (`avatars`):** Restrict uploads via RLS policy to `avatars/{auth.uid()}/*`.

## Related Documentation

- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
- [Architecture & folder structure](architecture.md)
