# Tasks

## 1. Shared observability and auth presentation helpers

- [x] 1.1 Add a shared default observability instance (`src/shared/infrastructure/observability/default-observability.ts` exporting `observability` typed as `Observability` backed by `ConsoleObservability`); verify `pnpm typecheck` passes.
- [x] 1.2 Add `src/features/auth/presentation/safe-redirect-path.ts` with `resolveSafeRedirectPath(value: string | null): string` covering safe internal paths with query/hash, fallback to `/`, rejection of absolute/protocol-relative/backslash/encoded-backslash/control-character values, and rejection of `/auth/callback` targets; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 1.3 Add `tests/unit/features/auth/presentation/safe-redirect-path.test.ts` covering all safe and unsafe cases including `/auth/callback`, `/auth/callback/`, traversal/normalization variants, and URL-manipulation edge cases; verify `pnpm test:unit tests/unit/features/auth/presentation/safe-redirect-path.test.ts` passes.
- [x] 1.4 Add `src/features/auth/presentation/auth-callback-error-code.ts` defining the closed public error code set (`missing_code`, `invalid_or_expired_link`, `auth_unavailable`, `invalid_account`, `profile_setup_failed`, `unexpected_error`), an exact-match parser returning `null` for missing/unknown/manipulated values, and a mapper from callback/use-case failure categories to public codes; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 1.5 Add `tests/unit/features/auth/presentation/auth-callback-error-code.test.ts` covering recognized codes, unknown/arbitrary manipulated values, missing input, and every failure-category mapping; verify `pnpm test:unit tests/unit/features/auth/presentation/auth-callback-error-code.test.ts` passes.

## 2. Session cleanup and observability in auth use cases

- [x] 2.1 Update `CompleteAuthCallbackUseCase` to receive `Observability`, log typed callback failures without sensitive data, and on `AuthUser.create` or `ensureInitialProfile` failure after a successful code exchange call `authGateway.signOut()` as best-effort cleanup while preserving the original error; log cleanup failures separately. Verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 2.2 Update `LoginWithPasswordUseCase` with the same `Observability` injection, failure logging, and best-effort `signOut()` cleanup after post-sign-in validation or provisioning failures while preserving the original error; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 2.3 Add a fake `Observability` test helper and update `tests/unit/features/auth/application/use-cases/complete-auth-callback.use-case.test.ts` and `login-with-password.use-case.test.ts` to assert cleanup sign-out on validation/provisioning failures, no sign-out on initial gateway failures, original-error preservation, cleanup-failure logging, and structured error logging; verify both test files pass with `pnpm test:unit tests/unit/features/auth/application/use-cases`.
- [x] 2.4 Update `createAuthContainer()` to inject the shared observability instance into `CompleteAuthCallbackUseCase` and `LoginWithPasswordUseCase`; update `tests/unit/features/auth/infrastructure/auth.container.test.ts` to mock the shared observability module and verify wiring behavior and existing six-use-case contract; verify `pnpm test:unit tests/unit/features/auth/infrastructure/auth.container.test.ts` passes.

## 3. Auth callback route and documentation

- [x] 3.1 Implement `src/app/auth/callback/route.ts` exporting `GET` that reads `code`, `next`, and provider error query parameters, logs route-level failures through observability, handles missing `code`/provider errors without invoking the use case, calls `createAuthContainer()` and `completeAuthCallbackUseCase` for valid codes, redirects successes to `resolveSafeRedirectPath(next)`, redirects failures to `/login?error=<public-code>` using the error mapper, and redirects unexpected exceptions to `unexpected_error` with detailed logging; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 3.2 Add `tests/unit/app/auth/callback/route.test.ts` mocking the auth container and observability to cover successful redirect to safe `next`, default `/`, unsafe `next` fallback, missing code, provider-reported error, each typed failure mapping, unexpected exception handling, and that authorization codes are not logged; verify `pnpm test:unit tests/unit/app/auth/callback/route.test.ts` passes.
- [x] 3.3 Update `docs/architecture.md` to place the callback route at `src/app/auth/callback/route.ts`, document Phase 1.4 route behavior, public error codes, safe redirect/loop guard, observability, and session cleanup; verify the section names the route, helper responsibilities, use-case cleanup, and error mapping.

## 4. Verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` and verify all pass for the completed change.

## Workflow follow-up

- Archive the change with `openspec archive phase-1-4-auth-callback` after implementation and review are complete.
- After archive, mark the Phase 1.4 items complete in `docs/implementation-roadmap.md`.
