# Design

## Context

See `proposal.md` for motivation. The existing foundation already provides most of the backend path:

- Phase 1.1–1.4 delivered `RequestPasswordResetUseCase`, `UpdatePasswordUseCase`, the request/update DTOs, `SupabaseAuthGateway` mappings (weak password, same password, missing/expired session, gateway errors), the request-scoped `createAuthContainer()`, and the `/auth/callback` route with safe `next` handling and public callback error codes.
- Phase 1.5 delivered the route contract (`src/shared/presentation/routes.ts`), the auth layout shell, the login page and Server Action patterns, `requireAuthenticatedUser` / `getOptionalAuthenticatedUser`, `redirectAuthenticatedVisitor`, and the `auth` i18n namespace.
- Phase 1.6 delivered `TextField`, `PasswordField`, and `FormMessage` under `src/shared/presentation/components/`.
- `next.config.ts` enables `cacheComponents`, so auth pages that read sessions/headers use `export const instant = false`.
- The project has no component test environment; Vitest tests are `.ts` unit tests in a `node` environment.
- `safe-redirect-path.ts` already accepts `/auth/reset-password` (it only rejects `/auth/callback` and unsafe external forms).

There is currently no recovery or reset-password route, schema, action, form, i18n copy, or forgot-password link, and no configured app origin for the Supabase recovery redirect URL.

## Goals / Non-Goals

**Goals:**

- Complete the password recovery flow with `/auth/recover`, `/auth/reset-password`, and the login entry link.
- Keep the domain, application, and infrastructure layers unchanged; add only shared route/config helpers and auth presentation code.
- Use a validated absolute app origin from `APP_URL` for the Supabase recovery redirect URL.
- Fail closed when the reset-password page or action has no verified session, while preserving the recovery session and redirecting to `/dashboard` after a successful update.
- Reuse the shared form components and existing action/observability patterns, keeping all copy in the `auth` namespace for `es` and `en`.

**Non-Goals:**

- Sign-up/registration UI, invites, OAuth, or account settings password changes.
- Custom client-side password strength rules; Supabase remains the authority.
- Changes to auth use cases, gateway behavior, container wiring, database schema, RLS, or dependencies.
- Automated browser/component tests or a new testing library.

## Decisions

### 1. `APP_URL` configuration and recovery redirect builder

Add `src/shared/infrastructure/app-url.ts` exporting `getAppOrigin(): string`. It validates the server-only `APP_URL` environment variable: required non-blank, absolute `http` or `https` URL, no credentials, no path other than `/`, and no query/hash; returns the normalized origin without a trailing slash. Unit tests mirror the existing Supabase config tests, stubbing the environment.

Add a small presentation helper (for example `src/features/auth/presentation/password-recovery-redirect.ts`) exporting `buildPasswordRecoveryRedirectUrl(appOrigin: string): string`, composing the origin with `routes.auth.callback({ next: routes.auth.resetPassword() })`. The recovery action calls `getAppOrigin()` and this helper, so the domain/application layer stays URL-agnostic.

Document `APP_URL` in `.env.example` (`http://localhost:3000`) and the README, and document that Supabase Auth Redirect URLs must allow `<APP_URL>/auth/callback` (including the `next` query parameter as required by Supabase's matching rules).

Alternatives considered: deriving the origin from request headers (rejected because proxy configuration and Host header handling are easier to get wrong, and links in emails should use a canonical origin) and passing a relative `redirectTo` (rejected because Supabase requires an absolute redirect URL).

### 2. Route contract extension

Add `routes.auth.recover()` -> `/auth/recover` and `routes.auth.resetPassword()` -> `/auth/reset-password` in `src/shared/presentation/routes.ts`. Keep them callable and relative like the existing builders, and update route tests. All code references use these builders instead of raw strings.

### 3. Shared auth presentation patterns and file layout

- Pages: `src/app/auth/recover/page.tsx` and `src/app/auth/reset-password/page.tsx`, both under the existing centered auth layout and both exporting `instant = false`.
- Schemas: `src/features/auth/presentation/recover.schema.ts` and `src/features/auth/presentation/reset-password.schema.ts`.
- Actions: extend `src/features/auth/presentation/auth.actions.ts` with `requestPasswordResetAction` and `resetPasswordAction` following the existing `useActionState`-compatible state pattern, request-context wrapper, request-id resolution, and generic logging of unexpected failures.
- Forms: `src/features/auth/presentation/recover-form.tsx` and `src/features/auth/presentation/reset-password-form.tsx` as client components composing the shared `TextField`, `PasswordField`, and `FormMessage` primitives.
- Login entry point: add the localized recovery link inside `LoginForm` (right-aligned above the submit button, matching the prototype) using `Link` and `routes.auth.recover()`.

Each schema stays self-contained instead of extracting a shared schema abstraction now; the email validation differs only in feature copy, and Phase 1.6 deliberately avoided over-generalizing shared primitives.

### 4. Recovery page behavior

- The recover page calls `redirectAuthenticatedVisitor()` so verified authenticated visitors go to `/dashboard`; lookup failures fail open and still render the form.
- The recover form shows an inline `role="status"` success confirmation with primary/success styling rather than extending `FormMessage` (which is intentionally an error alert). The confirmation copy is neutral ("if an account exists...") and does not confirm account presence. The form remains available for another request.
- The recover schema validates a trimmed email with required, maximum length 254, and email-format message keys. It reuses the same email rules as login.
- `requestPasswordResetAction` validates the input, resolves the app origin, builds the redirect URL, calls `createAuthContainer().requestPasswordResetUseCase.execute({ email, redirectTo })`, and returns `{ status: "success" }` on success or a safe generic error on gateway/unexpected failure. It logs unexpected failures with an operation identifier only, never the email or recovery link.
- The recover card follows the prototype `recover-card` structure: lock/reset icon in a primary-container circle, title, subtitle, email field, full-width primary button, and a footer link back to `/auth/login`.

### 5. Reset-password page and action

- The reset page calls `getOptionalAuthenticatedUser()` (not `requireAuthenticatedUser`, which would redirect to login and lose the recovery context). If no verified user is present, it renders a localized invalid/expired-link state with a call-to-action link to `routes.auth.recover()` instead of the form. It does not call `redirectAuthenticatedVisitor`, because the recovery session is authenticated and must stay on this page. Lookup errors are treated as no session (fail closed).
- The reset schema validates `newPassword` and `confirmPassword`: required, maximum length 256, exact match, and no trimming. There is no minimum length or strength rule in Zod; Supabase enforces strength. `confirmPassword` is only a local confirmation check and is never sent to the use case.
- `resetPasswordAction` parses the schema, checks `getOptionalAuthenticatedUser()` before calling the password update use case, and fails closed with the expired-link outcome when no verified session exists. Reflection: React `cache()` does not memoize in Server Actions, so this check performs a fresh server-verified lookup; the page still benefits from memoization during rendering.
- The action calls `createAuthContainer().updatePasswordUseCase.execute({ password: newPassword })`. On success it redirects to `routes.dashboard()`, keeping the recovery session active.
- Failure mapping: weak password -> localized weak-password message; same password -> localized same-password message; authentication failure (missing/expired session) -> localized expired-link outcome; gateway or unexpected failure -> generic localized message. Unexpected failures are logged without passwords. When the expired-link outcome is shown on the form, it includes a link to `/auth/recover`.
- The reset form uses `PasswordField` for both fields with `autoComplete="new-password"`, includes accessible labels and error wiring from the shared components, and follows the auth card styling. No reset card exists in the prototype, so it mirrors the existing login/recover card design.

### 6. Generalized callback error wording and i18n

- Update `callbackErrors` copy in `messages/es/auth.json` and `messages/en/auth.json` so `missing_code`, `invalid_or_expired_link`, and the other link-failure messages apply to both sign-in and recovery links instead of saying "sign-in link".
- Add `recover` and `resetPassword` groups plus `login.forgotPassword` to both auth catalogs with matching keys; the existing parity test must continue to pass. Keep all labels, validation keys, error outcomes, success/confirmation copy, and the expired-link CTA in the `auth` namespace; `common` already owns password visibility toggle labels.

### 7. Testing and documentation

- Unit tests: `getAppOrigin` validation, recovery redirect URL builder, route builders, recover/reset schemas, recover/reset actions (validation no-op, neutral success, session fail-closed, error mapping, redirect on reset success, request context, no password/email logging), and callback error wording where applicable.
- No new UI test dependency. Verify with `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, build, and a manual local recovery flow using Supabase email delivery.
- Documentation updates: `docs/architecture.md` (Phase 1.7 section), `docs/pwa-security.md` (reset page guard, session verification in the action, `APP_URL`/redirect allowlist, no sensitive logging), `docs/implementation-roadmap.md` (complete Phase 1.7 after archive), `.env.example`, and `README.md`.

## Risks / Trade-offs

- [Missing or invalid `APP_URL` breaks recovery email requests] -> Validate in `getAppOrigin`, return the generic safe action error, log the unexpected failure without sensitive input, and document required environment setup and tests.
- [Supabase redirect allowlist rejects the callback URL carrying `next`] -> Document the required allowlist pattern and include a full manual recovery flow verification in the tasks.
- [Keeping the recovery session after password update leaves a privileged session active] -> Accepted for the MVP; the session was created by a verified recovery link, the user lands on the protected dashboard, and logout remains available. Avoids changing global sign-out semantics.
- [Reset page cannot distinguish a recovery session from a normal authenticated session] -> Any verified session can update its password; this is authenticated behavior and future account settings can layer additional controls.
- [Generalizing callback error copy changes existing login messaging] -> Keep public error codes and fallback behavior unchanged; update only wording and verify both locales.
- [No automated component/e2e coverage for the new forms] -> Cover schemas, actions, guards, and helpers with unit tests, run typecheck/lint/build, and perform the manual Supabase flow.

## Migration Plan

Additive presentation, route, configuration, i18n, test, and documentation changes only. No database migration, dependency, or existing behavior removal.

1. Add `APP_URL` validation, `.env.example`/README documentation, and redirect URL helper + tests.
2. Extend the route contract and tests.
3. Add i18n keys and generalize callback error copy.
4. Implement recovery schema/action/form/page and the login link.
5. Implement reset schema/action/form/page with session guard and error mapping.
6. Update tests, docs, and verify lint, typecheck, unit tests, build, and manual recovery flow.

Rollback removes the new pages, schemas, actions, forms, helpers, i18n keys, tests, and docs, and reverts the login link and callback error wording. No persisted data is changed.
