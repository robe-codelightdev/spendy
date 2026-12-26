# PWA & Security Guardrails

- **Service Worker (`@serwist/next`):** Precache static assets only. Enforce `NetworkOnly` for `/api/**`, Supabase URLs, and requests containing `Next-Action` headers. Never cache dynamic financial data in Service Worker storage.
- **Auth Verification:** Always verify user identity on the server using `supabase.auth.getUser()` (never trust `getSession()` alone on the server).
- **Supabase Storage (`avatars`):** Restrict uploads via RLS policy to `avatars/{auth.uid()}/*`.

## Related Documentation

- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
- [Architecture & folder structure](architecture.md)
