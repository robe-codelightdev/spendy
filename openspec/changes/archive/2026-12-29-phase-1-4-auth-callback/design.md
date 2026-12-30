# Design

## Context

See `proposal.md` for motivation. The auth core (Phase 1.1–1.3) already provides:

- `CompleteAuthCallbackUseCase` and `LoginWithPasswordUseCase`, both calling `AuthGateway` and then `ProfileProvisioner`;
- `SupabaseAuthGateway` and `DrizzleProfileProvisioner` wired through the request-scoped `createAuthContainer()`;
- the `Observability` port and `ConsoleObservability` adapter;
- Supabase server client cookie writing from Route Handlers.

Existing constraints:

- `src/app/` is a thin routing layer and must not instantiate repositories or use cases directly.
- Clean Architecture dependency rules apply; `presentation/` may use the container and auth domain/application contracts.
- The auth container is request-scoped because the Supabase server client is request-scoped; observability is stateless and can be shared.
- No login page exists until Phase 1.5, and no callback links are generated until Phase 1.6, so Phase 1.4 delivers the endpoint contract those phases will consume.
- `cacheComponents` is enabled; the route reads request URL/cookies and must remain dynamic.

## Goals / Non-Goals

**Goals:**

- Deliver `GET /auth/callback` as a thin, testable Next.js Route Handler.
- Keep redirect targets safe, predictable, and free of automatic redirect loops.
- Expose a closed set of public callback error codes for the future login UI while keeping detailed failure data in observability.
- Close any session created during authentication when a later validation or provisioning step fails, in both callback and password login use cases.

**Non-Goals:**

- Login, recovery, or reset-password pages and forms (Phase 1.5–1.6).
- i18n messages or error rendering (Phase 1.5).
- Protected layouts or auth guards (Phase 1.5).
- Sentry/Axiom adapters or production telemetry configuration (Phase 7).
- Changes to Supabase auth ports, database schema, migrations, or dependencies.

## Decisions

### 1. Place the route at `src/app/auth/callback/route.ts` and keep it thin

- **Decision:** Implement `GET` in `src/app/auth/callback/route.ts`. The handler parses `code`, `next`, and any Supabase provider error query parameters; reads observability; invokes `createAuthContainer()` and `completeAuthCallbackUseCase`; and returns `NextResponse.redirect(new URL(path, request.url))`. Path validation and public error-code mapping live in auth presentation helpers under `src/features/auth/presentation/`.
- **Rationale:** Matches the roadmap and keeps `src/app/` as a thin routing layer. Route groups do not affect URLs; if a `(auth)` layout is added later for pages, the callback Route Handler is unaffected by layouts.
- **Alternatives considered:**
  - `src/app/(auth)/auth/callback/route.ts`: same URL, but extra nesting not needed for a Route Handler and conflicts with the documented roadmap path.
  - Inline parsing/mapping in the route: harder to unit test and easy to drift from the future login UI.

### 2. Safe internal `next` resolution with explicit loop guards

- **Decision:** Add a presentation helper `resolveSafeRedirectPath(value: string | null): string` that returns the supplied path only when it is a safe internal relative path; otherwise it returns `/`. Reject:
  - null/empty/whitespace-only values;
  - values not starting with `/`;
  - protocol-relative values (`//...`);
  - backslashes (`\`) and encoded backslashes (`%5c`, case-insensitive);
  - ASCII control characters;
  - values whose parsed URL origin differs from the placeholder origin;
  - normalized paths targeting `/auth/callback` (including trailing-slash/path variants).
  Preserve the normalized pathname plus allowed query/hash for safe paths.
- **Rationale:** Prevents open redirects and prevents the callback from redirecting back into itself. Errors always target `/login`, never the callback route, and no app route automatically redirects into `/auth/callback`; therefore a fallback to `/` cannot bounce back into the callback.
- **Redirect-loop review:** The callback route never redirects to itself and never redirects to an app route that calls the callback. With the Phase 1.5 guard in mind: after a successful callback with a missing session cookie, `/` may redirect unauthenticated users to `/login`; `/login` does not redirect back to `/auth/callback`. Failure always goes directly to `/login?error=...`. A possible future loop would require an authenticated-looking session that `/` rejects while `/login` redirects back to `/`; Phase 1.5 should keep login redirects conditional on the same server-verified user check and must not ignore callback error state. This change documents that invariant and avoids self-referential `next` targets.
- **Alternatives considered:**
  - Trusting any path starting with `/`: vulnerable to `//evil.com`/backslash open redirects.
  - Redirecting failures to `/`: would land on a protected route and create an extra login hop; login is the natural error surface.

### 3. Closed public callback error code set mapped at the route boundary

- **Decision:** Define a closed public code set in auth presentation:

  | Failure category | Public code |
  |---|---|
  | Missing `code` and no provider error | `missing_code` |
  | Provider-reported callback error (e.g. expired link/access denied) | `invalid_or_expired_link` |
  | `AuthenticationFailedError` from code exchange | `invalid_or_expired_link` |
  | `AuthGatewayError` | `auth_unavailable` |
  | `InvalidAuthUserError` | `invalid_account` |
  | `ProfileProvisioningError` (including `BaseCurrencyUnavailableError`) | `profile_setup_failed` |
  | Unexpected thrown exception | `unexpected_error` |

  The route redirects failures to `/login?error=<code>`. Add a parser helper that returns a code only for exact membership in the closed set and `null` for missing/unknown/manipulated values. Phase 1.5 login uses the parsed code (or its generic fallback) to select messages and never renders the raw query text.
- **Rationale:** Lets the login UI choose granular vs generic messaging while keeping internal details out of the URL. Query parameters are user-manipulable, so the allowlist and generic fallback prevent arbitrary text or unsupported states.
- **Alternatives considered:**
  - Always emitting a single generic code: simpler UI but loses actionable distinction such as expired link vs temporary failure.
  - Forwarding raw Supabase error text/codes: leaks provider details and is attacker-controllable.

### 4. Route-level and use-case observability with structured, non-sensitive context

- **Decision:** Add a shared default observability instance (wired by `createAuthContainer()` into the auth use cases) and use it in the callback route for route-level failures. Record failures with structured context:
  - `feature: "auth"`;
  - `operation`: e.g. `"auth_callback_route"`, `"complete_auth_callback"`, `"login_with_password"`;
  - typed `errorCode`, `errorName`, `errorMessage` where available;
  - route-level `reason` (`missing_code`, `provider_error`, `unexpected_error`) and a sanitized/bounded `providerErrorCode` when Supabase supplies one (allow `[a-z0-9_]+`, max 64 chars);
  - for cleanup failures, original error code plus cleanup error code/name/message.
  Never include authorization codes, passwords, session tokens, or raw query strings. Route redirects expose only the public code.
- **Rationale:** The user-facing surface stays stable and safe, while observability tools receive enough detail to distinguish provider outages, expired links, misconfigured base currency, and unexpected exceptions. `ConsoleObservability` now; Sentry/Axiom adapter later without changing callers.
- **Alternatives considered:**
  - Logging only the public code: insufficient to diagnose real failures.
  - Logging whole request objects/errors: risks leaking codes, tokens, or user data.
  - Deferring all observability to Phase 7: would leave this Phase 1.4 failure path blind during development.

### 5. Best-effort session cleanup in both auth use cases

- **Decision:** In `CompleteAuthCallbackUseCase` and `LoginWithPasswordUseCase`, once the gateway authentication succeeds, any subsequent failure from `AuthUser.create` or `ensureInitialProfile` triggers `authGateway.signOut()` before returning the original error. The sign-out cleanup is best-effort:
  - if it succeeds, session cookies are cleared by the existing gateway path;
  - if it returns an error or throws unexpectedly, the use case still returns the original failure and records the cleanup failure through `Observability`.
  Initial gateway failures do not trigger cleanup because no session exists.
- **Rationale:** Prevents leaving an authenticated session for a user whose login could not be completed, in both direct password login and callback flows. Returning the original error keeps user-facing error mapping and diagnostics stable.
- **Alternatives considered:**
  - Cleaning up only in the route: misses password login and mixes session rules into presentation.
  - Changing the error returned to the sign-out failure: hides the actual root cause.
  - Leaving the session in place: would let a failed flow reach protected routes as authenticated.

### 6. Testing seams

- **Decision:**
  - Unit-test `resolveSafeRedirectPath` and the public error-code parser/mapper directly under `tests/unit/features/auth/presentation/`.
  - Unit-test the callback Route Handler under `tests/unit/app/auth/callback/route.test.ts`, mocking `createAuthContainer()` and observability, asserting redirect `Location` values, use-case invocation/no invocation, and structured logging for missing code/provider errors/unexpected exceptions.
  - Extend use-case tests with a fake `Observability` and assert `signOut()` cleanup on post-auth failures, no cleanup on gateway failures, and preservation/logging of cleanup failures.
  - Update the auth container tests for the observability wiring and the new use-case constructor dependencies.
- **Rationale:** Presentation helpers and route outcome logic are covered without Next.js runtime or network/Supabase dependencies; use cases stay covered with in-memory fakes consistent with existing tests.
- **Alternatives considered:**
  - Only test the use case: leaves redirect and open-redirect/loop guards unverified.
  - End-to-end tests in this phase: no login/invite flow exists yet; E2E belongs to later phases.

## Risks / Trade-offs

- [Callback failure redirects to `/login`, which does not exist until Phase 1.5] -> Expected transitional behavior; the contract and public error codes are fixed now so Phase 1.5 can consume them without route changes.
- [Best-effort cleanup sign-out can fail, leaving an authenticated session after provisioning failure] -> Log cleanup failure with both original and cleanup errors; `/` guard only checks authenticated user in Phase 1.5, so no redirect loop is introduced, and retry/session-profile recovery can be addressed later.
- [Future login page redirects based on manipulated `?error=`] -> Parser only accepts the closed set and returns `null` for anything else; login must use generic fallback and never render raw query text.
- [Path normalization edge cases in `next`] -> Reject absolute/protocol-relative/backslash/control/self-callback values and test encoded and normalized variants; default to `/`.
- [Logging user-controlled provider error code] -> Validate length and character set before recording; never log full query object or tokens.
- [Shared observability instance vs per-request container] -> Observability adapter is stateless; sharing it mirrors shared infrastructure patterns and can later be swapped for Sentry/Axiom without changing route/use-case APIs.

## Migration Plan

Additive route, presentation helpers, shared observability instance, and tests, plus small behavior changes to existing use cases and container wiring. No database migration, dependency, or configuration change. Update `docs/architecture.md` with the Phase 1.4 route, error mapping, safe redirect, observability, and cleanup behavior. Rollback removes the route, helpers, shared observability instance, and new tests, and reverts use-case cleanup/observability wiring.

## Open Questions

None.
