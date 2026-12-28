# Design

## Context

See `proposal.md` for motivation. Phase 0 established the shared `Result` and `DomainError` kernel, shared ports, Supabase SSR clients, i18n, and CI. `src/features/auth/` has no implementation yet. Phase 1 is split into six small changes; this first unit delivers only the auth domain and application core so it can be tested without Next.js, Supabase, or a database.

Constraints from project docs:
- `domain/` has zero external imports.
- `application/` depends only on `domain/` and shared application ports/domain.
- Feature slices follow kebab-case role-suffixed file names, one primary class/interface per file, and no barrel files.
- Expected failures use `Result<T, E>` with concrete `DomainError` subclasses.
- Server identity verification must rely on `supabase.auth.getUser()`, never `getSession()` alone (implemented in Phase 1.2).

## Goals / Non-Goals

**Goals:**
- Define infrastructure-agnostic auth identity, errors, ports, DTOs, and use cases.
- Make login and callback profile provisioning orchestration explicit and unit-testable.
- Keep the core free of Supabase, Next.js, Drizzle, and React imports.

**Non-Goals:**
- Implementing `SupabaseAuthGateway`, `DrizzleProfileProvisioner`, containers, Server Actions, routes, forms, i18n catalogs, or the protected layout guard (Phase 1.2–1.6).
- Password update/reset submission after recovery, email confirmation flows beyond code exchange, magic links, or OAuth providers.
- Changing shared kernel or shared port contracts.

## Decisions

### 1. Feature layout follows the established slice structure
- **Decision:** Add `src/features/auth/domain/` with the user entity and concrete errors, and `src/features/auth/application/{ports,dtos,use-cases}/` with ports, DTOs, and use cases.
- **Rationale:** Matches `docs/architecture.md` and `docs/coding-conventions.md`, keeps imports explicit, and leaves `infrastructure/` and `presentation/` for later Phase 1 units.
- **Alternatives considered:**
  - Put auth contracts in `src/shared/`: rejected because these are auth-specific, not cross-cutting.
  - Create everything in one Phase 1 change: rejected to keep changes independently reviewable.

### 2. `AuthUser` is a validated domain entity created through a result-returning factory
- **Decision:** `AuthUser` exposes `id` and `email` and is created with a static factory returning `Result<AuthUser, InvalidAuthUserError>`. It requires a non-empty UUID identifier and a non-empty email containing `@`, trimming surrounding email whitespace.
- **Rationale:** Prevents invalid identities from infrastructure leaking into application logic; aligns with `Money`/`YearMonth` kernel pattern and avoids throwing for expected validation failures.
- **Alternatives considered:**
  - Plain TypeScript interface: simpler, but no shared validation seam.
  - Full RFC email validation in domain: unnecessarily strict for provider-returned identities; presentation validation handles form input.

### 3. Auth ports use `Result`-based async contracts
- **Decision:** `AuthGateway` exposes `signInWithPassword`, `sendPasswordResetEmail`, `updatePassword`, `signOut`, `exchangeCodeForSession`, and `getUser`; all return promises of `Result` values. `ProfileProvisioner` exposes `ensureInitialProfile({ userId, email })` returning `Result<void, ProfileProvisioningError>`.
- **Rationale:** Keeps provider failures explicit, makes use cases trivially testable with in-memory fakes, and lets Phase 1.2 map Supabase errors without changing application code.
- **Alternatives considered:**
  - Throw-and-catch in use cases: inconsistent with shared kernel error style.
  - Technically specific gateway methods (cookies/session objects): would leak Supabase semantics into application ports.

### 4. Domain errors are concrete and operation-oriented
- **Decision:** Add `InvalidAuthUserError` (`INVALID_AUTH_USER`), `AuthGatewayError` (`AUTH_GATEWAY_ERROR`) for provider/transport failures, `AuthenticationFailedError` (`AUTHENTICATION_FAILED`) for rejected credentials or codes, and `ProfileProvisioningError` (`PROFILE_PROVISIONING_FAILED`) for provisioning failures.
- **Rationale:** Lets presentation and observability distinguish expected auth rejection, provider/transport failures, and profile persistence failures while keeping a small error set. Concrete errors follow existing convention.
- **Alternatives considered:**
  - One generic `AuthError` with string codes: less type-safe and less idiomatic for the codebase.
  - Separate error per Supabase error message: exposes provider details and fragments error handling.

### 5. Login and callback use cases orchestrate profile provisioning
- **Decision:** `LoginWithPasswordUseCase` and `CompleteAuthCallbackUseCase` call the gateway first and, on success, invoke `ProfileProvisioner.ensureInitialProfile` with the authenticated user's id and email before returning success. Provisioning failure is returned as a failure.
- **Rationale:** Initial profile creation on first sign-in must work for both password login with an immediate session and PKCE callback exchange. Keeping it in application orchestration makes the requirement explicit and testable; the provisioner is idempotent.
- **Alternatives considered:**
  - Provision only in the callback route: would miss immediate password sessions.
  - Provision in the protected layout guard: spreads side effects across every request and mixes concerns.

### 6. Use-case inputs/outputs are DTO files; construction uses manual constructor injection
- **Decision:** Each use case has a matching `*.dto.ts` with `Input`/`Output` types where applicable, receives its ports via constructor parameters, and exposes `execute(input)`. DTOs for passthrough operations stay minimal; password reset takes `{ email, redirectTo }` and password update takes `{ password }`.
- **Rationale:** Matches project naming and future container wiring; constructor injection keeps tests simple and avoids framework coupling.
- **Alternatives considered:**
  - Functions instead of classes: conflicts with `<UseCase>UseCase` class convention.
  - Global singletons: rejected by manual DI rule.

### 7. Tests use in-memory port fakes under the mirrored test tree
- **Decision:** Add Vitest suites under `tests/unit/features/auth/` mirroring domain and application paths, with simple in-memory or spy fake gateway/provisioner implementations that record calls and return configurable results.
- **Rationale:** Verifies orchestration and failure propagation without mocking Supabase modules; coverage includes domain validation, each use case, call ordering, and no provisioning on authentication failure.

## Risks / Trade-offs

- [Profile provisioning succeeds after session creation but fails to write profile] → Provisioner idempotency and error propagation keep behavior deterministic; Phase 1.2–1.3 implement retry-safe provisioning and future guard/routes can recover on next sign-in.
- [Error taxonomy may need expansion when Supabase error codes are mapped] → Start with a small concrete set; extend additively in Phase 1.2 without changing use-case contracts.
- [Email validation is intentionally lightweight] → Supabase owns identity verification; presentation adds stricter input validation in Phase 1.4.
- [No container exists yet, so use cases are not wired] → Phase 1.2 adds `auth.container.ts`; Phase 1.1 tests instantiate use cases directly.

## Migration Plan

Additive source and test files plus a small architecture docs update. No database, dependency, runtime route, or configuration migration. Rollback removes `src/features/auth/` core files, mirrored tests, and the docs addition.

## Open Questions

None.
