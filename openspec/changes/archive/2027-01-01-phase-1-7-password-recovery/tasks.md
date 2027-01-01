# Tasks

## 1. App URL Configuration and Route Contract

- [x] 1.1 Add `src/shared/infrastructure/app-url.ts` exporting `getAppOrigin()` that validates `APP_URL` as a required absolute `http(s)` origin without credentials, path, query, or hash and returns the normalized origin; verify `tests/unit/shared/infrastructure/app-url.test.ts` covers valid origins, trailing-slash normalization, and rejection of missing/invalid values.
- [x] 1.2 Add `src/features/auth/presentation/password-recovery-redirect.ts` exporting `buildPasswordRecoveryRedirectUrl(appOrigin)` from the auth callback route builder with `next=/auth/reset-password`; verify unit tests cover the absolute callback URL and encoded `next` value.
- [x] 1.3 Add `routes.auth.recover()` returning `/auth/recover` and `routes.auth.resetPassword()` returning `/auth/reset-password` in `src/shared/presentation/routes.ts`; verify updated `tests/unit/shared/presentation/routes.test.ts` covers canonical paths, relative-only output, and existing route behavior.
- [x] 1.4 Document `APP_URL` in `.env.example` and `README.md` and document the Supabase Auth Redirect URLs allowlist requirement for `<APP_URL>/auth/callback` with the `next` query parameter in `docs/pwa-security.md` and `README.md`; verify the documented examples match the validation rules and setup steps.

## 2. i18n Catalogs and Login Recovery Entry

- [x] 2.1 Add `login.forgotPassword`, `recover`, and `resetPassword` messages to `src/shared/infrastructure/i18n/messages/es/auth.json` and `en/auth.json`, and generalize callback link-failure copy so it is not sign-in specific; verify the auth catalog parity test passes and both locales contain matching keys.
- [x] 2.2 Add the right-aligned "Forgot your password?" `Link` to `routes.auth.recover()` in `src/features/auth/presentation/login-form.tsx` using the localized label; verify `pnpm typecheck` and `pnpm lint` pass and the link renders for unauthenticated login visitors.

## 3. Password Recovery Request Flow

- [x] 3.1 Add `src/features/auth/presentation/recover.schema.ts` validating a trimmed required email with maximum length and invalid-email message keys; verify `tests/unit/features/auth/presentation/recover-schema.test.ts` covers trimming, valid input, missing/invalid email, and maximum length.
- [x] 3.2 Add `requestPasswordResetAction` to `src/features/auth/presentation/auth.actions.ts` with safe state/error types, request-id context, `getAppOrigin()` plus redirect builder, and `requestPasswordResetUseCase`; verify `tests/unit/features/auth/presentation/recover-action.test.ts` covers validation without use-case invocation, neutral success state, gateway failure, unexpected failure with no email logging, and request-context propagation.
- [x] 3.3 Add `src/features/auth/presentation/recover-form.tsx` and `src/app/auth/recover/page.tsx` with `instant = false`, `redirectAuthenticatedVisitor()`, the prototype-aligned recovery card, shared form components, neutral `role="status"` confirmation, back-to-login link, and safe error rendering; verify `pnpm typecheck`, `pnpm lint`, and manual rendering of the recover page pass.

## 4. Reset-Password Flow

- [x] 4.1 Add `src/features/auth/presentation/reset-password.schema.ts` validating required `newPassword` and `confirmPassword`, maximum length, and exact match without trimming or strength rules; verify `tests/unit/features/auth/presentation/reset-password-schema.test.ts` covers valid matching input, missing fields, length limit, mismatch, no trimming, and acceptance of any non-empty password within bounds.
- [x] 4.2 Add `resetPasswordAction` to `src/features/auth/presentation/auth.actions.ts` that validates input, verifies the session through `getOptionalAuthenticatedUser()` before invoking `updatePasswordUseCase`, maps weak/same/session/gateway/unexpected failures to safe states, keeps the session, and redirects to `/dashboard` on success; verify `tests/unit/features/auth/presentation/reset-password-action.test.ts` covers validation no-op, missing-session fail-closed, each mapped failure, success redirect, request context, and no password logging.
- [x] 4.3 Add `src/features/auth/presentation/reset-password-form.tsx` and `src/app/auth/reset-password/page.tsx` using `instant = false`, `getOptionalAuthenticatedUser()`, an invalid/expired-link state with a CTA to `/auth/recover`, shared password fields with `autoComplete="new-password"`, and an expired-link CTA on action failure; verify `pnpm typecheck`, `pnpm lint`, and manual rendering of both session states pass.
- [x] 4.4 Update `docs/architecture.md` with the Phase 1.7 recover/reset pages, schemas, actions, session guard, redirect flow, and `APP_URL` redirect builder; verify documented paths and behaviors match the implementation.

## 5. Integration Verification and Roadmap

- [x] 5.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, and `pnpm build`; verify all pass with no cache-components/runtime-data errors.
- [ ] 5.2 Perform a manual full recovery flow with a local Supabase project: request a recovery email from `/auth/recover`, confirm the neutral success message, open the link through `/auth/callback?next=/auth/reset-password`, update the password, land on `/dashboard`, and verify invalid/expired link and weak/same-password feedback paths; confirm the Supabase redirect allowlist and `APP_URL` setup work as documented.
- [x] 5.3 Update `docs/implementation-roadmap.md` Phase 1.7 entries to match the delivered scope and mark the phase complete; verify no stale Phase 1.7 items or paths remain.

## Workflow follow-up

- Archive the change after review and verification are complete.
- Verify the archived `auth` and `app-routing` specs and project documentation reflect the recovery and reset-password behavior.
