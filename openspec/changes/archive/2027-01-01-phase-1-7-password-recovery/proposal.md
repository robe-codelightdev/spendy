# Proposal

## Why

Phase 1 delivered login, logout, the protected shell, and the auth domain use cases for password recovery and password update, but users still have no way to recover access if they forget their password. Phase 1.7 completes the auth experience by connecting the existing recovery and update use cases to mobile-first UI routes, safe redirect configuration, and localized feedback.

## What Changes

- Add the `/auth/recover` page with a recovery email form, a neutral confirmation message that does not reveal account existence, and a link back to `/auth/login`.
- Add the `/auth/reset-password` page with a new-password form, session verification, and an invalid/expired-link state with a call to action to request a new recovery link.
- Add the "Forgot your password?" link to `/auth/login` pointing to `/auth/recover`.
- Add recovery and reset-password Zod schemas, Server Actions, and mobile-first client forms composing the shared `TextField`, `PasswordField`, and `FormMessage` components.
- Send recovery links through `/auth/callback` with `next=/auth/reset-password` using an absolute app origin configured through the `APP_URL` environment variable, and document the required Supabase redirect URL allowlist configuration.
- Keep the authenticated recovery session after a successful password update and redirect the user to `/dashboard`.
- Generalize callback error copy so invalid, expired, or incomplete links read appropriately for both sign-in and password recovery.
- Add recovery and reset-password messages to the `auth` i18n namespace for `es` and `en`.
- Update the shared route contract, unit tests, security/architecture/roadmap documentation, and OpenSpec specs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: Adds password recovery and reset-password pages, the login recovery entry point, session-aware reset access, recovery action feedback, and reset action error handling while leaving password strength policy to Supabase.
- `app-routing`: Adds canonical route builders for `/auth/recover` and `/auth/reset-password`.

## Impact

- **Presentation and routes:** New pages under `src/app/auth/recover/` and `src/app/auth/reset-password/`, new auth schemas/actions/forms, login page link, shared route builders, and helper/configuration for building the absolute recovery callback URL.
- **Configuration and external systems:** New server-only `APP_URL` environment variable plus Supabase Auth redirect URL allowlist configuration for `/auth/callback` with the `next` query parameter. No database migration or dependency change.
- **Testing and documentation:** New schema/action/helper/route unit tests; updates to `docs/architecture.md`, `docs/pwa-security.md`, `docs/implementation-roadmap.md`, `.env.example`, and `README.md`.
- **Out of scope:** Sign-up/registration UI, account settings password change, login-page signup links, and custom client-side password strength rules.
