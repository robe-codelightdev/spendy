# Proposal

## Why

Phase 1.1–1.3 delivered the auth domain, Supabase gateway, initial profile provisioning, and the `CompleteAuthCallbackUseCase`, but no HTTP entry point exists yet for Supabase Auth links (password recovery, email confirmation, invites, future OAuth). Phase 1.4 adds the `/auth/callback` route so Supabase can deliver a PKCE authorization code, the app exchanges it for a session, provisions the initial profile, and redirects the user safely. It also closes a session-leak gap: if post-authentication validation or profile provisioning fails after Supabase has already created a session, that session must be signed out, and callback failures must be diagnosable through observability without exposing sensitive details to users.

## What Changes

- Add `src/app/auth/callback/route.ts` handling `GET /auth/callback`:
  - parse `code` and `next` query parameters without logging the authorization code or tokens;
  - return a callback error redirect without invoking the use case when `code` is missing;
  - exchange the code and provision the initial profile through `createAuthContainer()` and `CompleteAuthCallbackUseCase`;
  - redirect successful callbacks to a validated internal `next` path, falling back to `/`, and reject unsafe or self-referential callback paths;
  - redirect failures to `/login?error=<public-code>` using a stable public error code set while recording the real typed error through `Observability`.
- Add auth presentation helpers for:
  - resolving a safe internal redirect path (rejecting absolute URLs, protocol-relative URLs, backslashes, control characters, and `/auth/callback`, with `/` fallback);
  - exposing and parsing the closed set of public callback error codes (`missing_code`, `invalid_or_expired_link`, `auth_unavailable`, `invalid_account`, `profile_setup_failed`, `unexpected_error`) with a generic fallback for missing or unknown values.
- Update auth use cases so any failure after authentication succeeded closes the newly created session via `AuthGateway.signOut()` as a best-effort cleanup:
  - `CompleteAuthCallbackUseCase`: failures from `AuthUser.create` or `ensureInitialProfile`;
  - `LoginWithPasswordUseCase`: the same failures after successful `signInWithPassword`.
  - Preserve and return the original error; if cleanup sign-out fails, log the cleanup failure through `Observability`.
- Wire `Observability` (`ConsoleObservability`) into the auth container and relevant auth use cases/entry handling so callback and cleanup failures carry structured context (`feature`, `operation`, `errorCode`, `errorName`, `errorMessage`) while user-facing redirects expose only public codes.
- Update `docs/architecture.md` to place the callback route at `src/app/auth/callback/route.ts` and document the Phase 1.4 route, error mapping, observability, and session cleanup behavior.
- Add unit tests for safe redirect resolution, public error code parsing/fallback, callback route outcomes and redirects, use-case session cleanup, and container observability wiring.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: Add requirements for the auth callback route contract (code exchange, profile provisioning, safe `next` redirect, public error redirect codes, observability detail, no redirect loops), public callback error code fallback behavior, and best-effort session cleanup when post-authentication validation or provisioning fails in callback and password login use cases.

## Impact

- Affected code: `src/app/auth/callback/route.ts`, `src/features/auth/presentation/`, `src/features/auth/application/use-cases/`, `src/features/auth/infrastructure/auth.container.ts`, `tests/unit/features/auth/`, `tests/unit/app/auth/callback/`, and `docs/architecture.md`.
- Existing behavior changes: `CompleteAuthCallbackUseCase` and `LoginWithPasswordUseCase` now call `signOut()` when validation/provisioning fails after a successful authentication step, and receive `Observability` as a dependency.
- Dependencies: no new packages; uses the existing `Observability` port and `ConsoleObservability` adapter.
- Excludes: login/recover/reset-password pages, Server Actions, UI messages and i18n namespace, protected layout guard, and Sentry/Axiom adapters (later Phase 1.5–1.6 and Phase 7).
