# Design

## Context

See `proposal.md` for motivation. Phase 1.1 established `src/features/auth/domain/` and `application/` with `AuthGateway` covering all six auth operations, `ProfileProvisioner`, DTOs, and use cases. Phase 1.2 connects those contracts to Supabase without changing application ports or use-case contracts.

Existing constraints that shape the approach:
- `domain/` has zero external imports; `application/` depends only on auth domain and shared domain/application contracts.
- `infrastructure/` implements ports and owns `<feature>.container.ts` composition roots.
- `createSupabaseServerClient()` is async because it awaits Next.js `cookies()`, and it is request-scoped.
- `getUser()` is the only server-verified identity lookup; `getSession()` must not be used.
- Expected failures use `Result<T, E>` with concrete `DomainError` subclasses and stable `code` values.

## Goals / Non-Goals

**Goals:**
- Implement `SupabaseAuthGateway` entirely inside `infrastructure/` with explicit Supabase-to-domain outcome mapping.
- Make per-request container construction explicit through an async factory.
- Expose stable, distinguishable weak-password and same-password error codes without breaking existing use-case contracts.
- Keep gateway and container behavior unit-testable without network access or module mocking of Supabase internals.

**Non-Goals:**
- Implementing `DrizzleProfileProvisioner` or wiring login/callback use cases (Phase 1.3).
- Routes, Server Actions, forms, i18n messages, protected layout, or UI error rendering (Phase 1.4-1.6).
- Changing `AuthGateway` or `ProfileProvisioner` method signatures.
- Adding new dependencies or altering shared Supabase SSR helpers.

## Decisions

### 1. Place the gateway and container in auth infrastructure with constructor injection

- **Decision:** Add `src/features/auth/infrastructure/supabase-auth-gateway.ts` implementing `AuthGateway`, and `src/features/auth/infrastructure/auth.container.ts` as the composition root. `SupabaseAuthGateway` receives the Supabase client through its constructor.
- **Rationale:** Keeps Supabase primitives and Next.js cookie access out of `application/` and makes the adapter constructible with a small fake in unit tests. The container is the only place that imports both `createSupabaseServerClient` and the gateway/use cases.
- **Alternatives considered:**
  - Importing Supabase directly inside use cases: violates dependency rules.
  - Gateway creating its own server client internally: hides the request-scoped dependency and makes isolated unit tests require module mocks.

### 2. Translate Supabase outcomes with a table-driven error classifier

- **Decision:** Each gateway method calls one Supabase auth method, catches unexpected thrown exceptions, and maps the returned error into the port's typed `Result` error union. Use the exported Supabase type guards (`isAuthSessionMissingError`, `isAuthApiError`, etc. from `@supabase/supabase-js`) and provider error codes to classify expected rejections.
- **Rationale:** Centralizing classification avoids inconsistent per-method behavior and keeps provider details inside infrastructure. Expected authentication rejections become `AuthenticationFailedError` (or concrete subclasses); everything else becomes `AuthGatewayError`.
- **Mapping summary:**

| Operation | Success | Expected authentication failure | Gateway error |
| --- | --- | --- | --- |
| `signInWithPassword` | user record | invalid credentials, unconfirmed email, banned account | other provider/transport failures |
| `exchangeCodeForSession` | user record | invalid/expired code or missing PKCE verifier | other provider/transport failures |
| `updatePassword` | `void` | missing/rejected session refresh, weak password, same password, reauthentication rejection | other provider/transport failures |
| `sendPasswordResetEmail` | `void` | none | any error |
| `signOut` | `void` | none | any error |
| `getUser` | user record or `null` | none (`AuthSessionMissingError` and rejected session refresh map to successful `null`) | other provider/transport failures |

- **Alternatives considered:**
  - Mapping every provider error to `AuthGatewayError`: loses expected rejection semantics and forces use cases/UI to inspect provider messages.
  - Mapping all 4xx responses to authentication failures: misclassifies rate limits and validation/provider failures.

### 3. Distinguish weak and reused password errors in the domain

- **Decision:** Add `WeakPasswordError` (`weak-password.error.ts`, code `WEAK_PASSWORD`) and `SamePasswordError` (`same-password.error.ts`, code `SAME_PASSWORD`) extending `AuthenticationFailedError`. Annotate `AuthenticationFailedError.code` as `string` so subclasses can override the literal value. Map Supabase `weak_password` and `same_password` to these classes in `updatePassword`.
- **Rationale:** Existing ports, DTOs, and use cases keep accepting `AuthenticationFailedError`, including subclasses, while UI can choose different messages from `error.code` or `instanceof`. This follows the additive error-taxonomy extension noted as a risk in Phase 1.1.
- **Alternatives considered:**
  - Separate unrelated errors extending `DomainError`: would require widening port/DTO unions and duplicate existing authentication-failure handling.
  - A single `AuthenticationFailedError` with a reason string: less type-safe and less consistent with the project's concrete-error convention.
  - Adding `_CODE` to error code strings: redundant with the `code` property and inconsistent with existing codes.

### 4. Pass missing provider emails as empty strings for domain validation

- **Decision:** When mapping a Supabase user, use `user.email ?? ""`; do not throw or invent a gateway error for a missing email. `AuthUser.create` then rejects the record with `InvalidAuthUserError`.
- **Rationale:** Supabase's `User.email` type is optional even though email is configured as required at the provider and app level. Keeping identity validation in the domain preserves the boundary and existing error contract.
- **Alternatives considered:**
  - Returning `AuthGatewayError`: conflicts with the requirement that invalid identities surface as `InvalidAuthUserError`.
  - Omitting the email field: violates the required `AuthenticatedUserRecord` shape.

### 5. Container is an async per-request factory covering gateway-only use cases

- **Decision:** Export `createAuthContainer()` from `auth.container.ts`. It awaits `createSupabaseServerClient()` once per call, constructs one `SupabaseAuthGateway`, and returns `getAuthenticatedUserUseCase`, `logoutUseCase`, `requestPasswordResetUseCase`, and `updatePasswordUseCase`. Login and callback use cases are not wired until Phase 1.3 provides `DrizzleProfileProvisioner`.
- **Rationale:** A module-level singleton would reuse request-scoped cookies across requests. Wiring only four use cases avoids temporary production stubs; Phase 1.3 extends the same factory with the provisioner and remaining use cases. `createAuthContainer` reflects the async factory nature rather than the synchronous `authContainer` object convention, and the convention/docs will note this request-scoped variant.
- **Alternatives considered:**
  - Synchronous `authContainer` object: cannot await `cookies()` and risks cross-request client reuse.
  - Wiring login/callback with a fake or pending provisioner: introduces temporary production code or a fail-fast error path that no consumer needs yet.

### 6. Unit tests inject fake clients and mock only the server client factory

- **Decision:** Add mirrored Vitest suites under `tests/unit/features/auth/`: gateway tests pass a fake Supabase auth client through the constructor (with a narrow test helper cast where necessary), container tests mock `@/shared/infrastructure/supabase/server-client`, and domain tests cover the new error classes. Tests cover success mapping, each error category, missing-session `getUser`, missing email passthrough, unexpected thrown errors, and fresh-client-per-container behavior.
- **Rationale:** Tests remain fast and deterministic without network calls or internal Supabase module mocking, while the container test verifies actual wiring.
- **Alternatives considered:**
  - Mocking `@supabase/ssr` in gateway tests: unnecessary since the gateway receives an already-created client.

## Risks / Trade-offs

- [Supabase may return provider error codes not listed in the installed SDK types] -> Classify an explicit set of known authentication rejection codes and default unknown provider errors to `AuthGatewayError`; add codes additively when observed.
- [Mapping rejected login cases such as unconfirmed email and banned accounts to generic `AuthenticationFailedError` loses those distinctions] -> Acceptable for MVP; they remain authentication failures rather than provider errors, and the concrete-subclass pattern makes specific errors easy to add later without changing contracts.
- [A thrown non-provider error in a Supabase client could hide useful diagnostics if swallowed] -> Preserve a clear gateway error message and map without throwing; future observability wiring can log cause details at boundaries.
- [Developers may treat the container as a module singleton] -> Document the async request-scoped factory convention in `docs/architecture.md` and cover fresh-client behavior in tests.
- [Base `AuthenticationFailedError.code` widening from literal to `string` slightly weakens literal typing on the base class] -> Concrete subclasses carry exact codes; tests assert stable code values for each error class.

## Migration Plan

Additive source, test, and documentation files only. No database, dependency, route, or configuration migration. Rollback removes the new infrastructure/domain files, their mirrored tests, and reverts the base error annotation and docs section.

## Open Questions

None.
