# Design

## Context

See `proposal.md` for motivation and `specs/profile/spec.md` for the behavior contract. Phase 1.3 already creates initial `profiles` rows through `DrizzleProfileProvisioner` in the `auth` slice, using defaults (`light`, `es`, `America/Montevideo`, `UYU`) and audit actors. The `profiles` table and `profile` feature flag already exist; this phase adds the `profile` slice itself without touching the provisioner, schema, or UI.

Existing constraints that shape the approach:

- `domain/` has zero external imports; `application/` depends only on profile domain and shared domain/application contracts; `infrastructure/` implements ports.
- Shared contracts are available for this slice: `Result<T, E>`, `DomainError`, `Observability`, and the constructor-injected `Database` type from `src/shared/infrastructure/db/client.ts`.
- Auth established the conventions to follow: immutable entities with `create()` returning `Result`, concrete domain errors, adapters that convert failures to typed `Result` errors instead of throwing, container composition, and Drizzle tests via `drizzle-orm/pg-proxy` with no database or network.
- `Observability` already adds `requestId` from `AsyncLocalStorage`; profile logs add structured context and `userId`.
- The shared Drizzle client uses `DATABASE_URL` and may connect with a role that bypasses RLS, so repository queries must scope ownership explicitly by `id` and `deleted_at IS NULL` rather than relying on RLS alone.

## Goals / Non-Goals

**Goals:**

- Provide a pure, immutable profile domain model with explicit field bounds, fixed preference values, geographic IANA timezone validation, and immutable identity/base-currency fields.
- Expose `GetProfile` and `UpdateProfile` through `Result`-based use cases keyed by a server-verified `userId`, without reading sessions or cookies in the profile slice.
- Persist profile updates through Drizzle with `updated_at`/`updated_by` audit updates and soft-delete filtering.
- Capture detailed failure causes in observability while returning generic persistence errors and never logging profile field values.
- Keep the repository and use cases unit-testable without a database or `DATABASE_URL`.

**Non-Goals:**

- Database migrations, `CHECK` constraints, or triggers enforcing immutability and bounds (Phase 2.2 and later).
- Settings route, UI, Zod schemas, Server Actions, i18n catalogs, or user-facing error mapping (Phase 2.3).
- Avatar upload, Supabase Storage policies, or `avatarUrl` writes (Phase 2.4).
- Applying persisted locale/theme at runtime or feature-flag checks at entry boundaries (Phase 2.3/2.5).
- Refactoring the auth `DrizzleProfileProvisioner`, restoring soft-deleted profiles, or exposing profile reads to auth flows.
- Transactions, optimistic locking, or a new dependency.

## Decisions

### 1. Immutable `Profile` entity with a `Timezone` value object and bounded fields

- **Decision:** `Profile` is an immutable domain entity with a private constructor, `Profile.create(input)` returning `Result<Profile, ProfileError>`, and `update(changes)` returning a new `Result`. Editable fields are `fullName`, `theme`, `locale`, and `timezone`; `id`, `email`, `baseCurrencyId`, and `avatarUrl` are read-only in this phase. Bounds and validation rules:
  - `id`, `baseCurrencyId`: UUID regex, 36 characters.
  - `email`: trimmed, valid email pattern, maximum 254 characters.
  - `fullName`: trimmed; blank/whitespace normalized to `null`; maximum 120 characters.
  - `avatarUrl`: trimmed; blank/empty normalized to `null`; maximum 2048 characters; must parse as an `http(s)` URL.
  - `theme`: `"light" | "dark"`; `locale`: `"es" | "en"`, exact membership.
  - `timezone`: delegated to a `Timezone` value object (`domain/timezone.vo.ts`), trimmed, non-empty, maximum 64 characters, validated against `Intl.supportedValuesOf("timeZone")`, and explicitly rejecting `UTC`, `Etc/*`, `GMT`, and fixed-offset values. The entity stores the validated timezone string.
- **Rationale:** Product bounds are needed because Postgres `text` has no length limit and V8's maximum string length is impractical; these values leave comfortable margin over realistic inputs while rejecting abuse. A dedicated timezone value object keeps the non-trivial IANA rule isolated and testable. `Intl` is a runtime built-in, so the domain still has zero external imports. Geographic-only timezones match the product expectation that users select a real location zone rather than `UTC`/offset aliases; Node 24's `supportedValuesOf` already excludes UTC/Etc, and explicit deny checks keep behavior stable across ICU versions.
- **Alternatives considered:**
  - Validating all fields inline inside the entity without a `Timezone` value object: fewer files, but mixes a non-trivial validation rule into the entity.
  - Accepting any timezone that `Intl.DateTimeFormat` resolves: simpler and accepts `UTC`/`Etc/UTC`, which conflicts with the product decision.
  - Relying only on database column types: currently insufficient, and DB-level constraints are deferred to Phase 2.2.
  - Dedicated value objects for `FullName`, `Email`, or theme/locale: heavier than needed for simple bounded strings or two-value unions.

### 2. Concrete profile error taxonomy returned through `Result`

- **Decision:** Profile errors live in `src/features/profile/domain/` following the auth slice convention and all extend `DomainError` with stable codes:
  - `InvalidProfileError` (`INVALID_PROFILE`) for identity/email/full-name/avatar bounds and format violations, with a non-sensitive rule-describing message.
  - `InvalidProfileThemeError` (`INVALID_PROFILE_THEME`), `InvalidProfileLocaleError` (`INVALID_PROFILE_LOCALE`), and `InvalidProfileTimezoneError` (`INVALID_PROFILE_TIMEZONE`) for preference/timezone rejections.
  - `ImmutableProfileFieldError` (`IMMUTABLE_PROFILE_FIELD`) for attempts to change read-only/immutable fields, naming the attempted field without values.
  - `ProfileNotFoundError` (`PROFILE_NOT_FOUND`) when no active profile exists.
  - `ProfilePersistenceError` (`PROFILE_PERSISTENCE_FAILED`) with a generic non-sensitive message for unexpected database failures.
  Expected failures are always returned via `Result`; no expected failure is thrown.
- **Rationale:** Concrete errors match the existing auth pattern (`WeakPasswordError`, `BaseCurrencyUnavailableError`) and keep failure detection machine-readable for tests and observability. Separating persistence/not-found from validation lets Phase 2.3 map safe actionable messages without string matching. Generic persistence messages avoid leaking database internals to callers.
- **Alternatives considered:**
  - One `ProfileError` with a `reason` field: rejected in earlier auth work as less type-safe than concrete classes.
  - Throwing from domain/repository methods: makes expected failures invisible in signatures and inconsistent with the rest of the codebase.

### 3. Reject immutable/read-only changes in both the domain and `UpdateProfileUseCase`

- **Decision:** `Profile.update()` accepts a patch type limited to editable fields but also performs a runtime guard that rejects any patch object containing `id`, `email`, `baseCurrencyId`, or `avatarUrl`. Independently, `UpdateProfileUseCase` inspects its raw input object for those forbidden keys before reading the profile, logs the attempted field name, and returns `err(new ImmutableProfileFieldError(field))` without calling the repository. Domain validation still validates every newly supplied editable value.
- **Rationale:** TypeScript excess-property checks can be bypassed by casts or untyped transport payloads, and the roadmap explicitly requires rejection in both layers. Checking at the use case avoids unnecessary database reads on tampered input, while the entity guard protects any future caller that constructs an update directly.
- **Alternatives considered:**
  - Omitting immutable fields from types only: weaker runtime guarantee and cannot produce the typed immutable error required by the spec.
  - Relying only on the Phase 2.3 Zod schema or Phase 2.2 SQL migration: neither protects use case/domain callers in isolation.

### 4. Use cases accept a verified `userId` and operate on active profiles only

- **Decision:** `GetProfileInput` and `UpdateProfileInput` carry `userId: string` and no session/auth dependency. The repository port defines `findById(userId)` and `update(...)`, both returning `Result` and both filtering `id = userId AND deleted_at IS NULL`. `GetProfileUseCase` returns `err(new ProfileNotFoundError())` when no active profile exists. `UpdateProfileUseCase` loads the active profile, applies `profile.update()`, persisting only when editable changes exist, and returns the updated profile; a missing/deleted row maps to `ProfileNotFoundError`. DTO outputs expose the profile's domain fields (not audit timestamps).
- **Rationale:** Phase 2.3 obtains `userId` from `requireAuthenticatedUser()` / `getOptionalAuthenticatedUser()` based on server-verified Supabase identity; keeping the profile slice independent from auth ports avoids cross-feature coupling and keeps `createProfileContainer()` synchronous. Treating soft-deleted profiles as absent ensures inactive records are never shown or modified.
- **Alternatives considered:**
  - Injecting `AuthGateway` into profile use cases: couples the profile application layer to auth and requires a request-scoped async container.
  - Reading cookies/session inside presentation-agnostic use cases: violates layering and makes tests depend on Next.js request context.
  - Not filtering `deleted_at`: would expose retired profiles, contradicting soft-delete semantics.

### 5. `DrizzleProfileRepository` with explicit audit updates and caught persistence failures

- **Decision:** `DrizzleProfileRepository` receives `(db: Database, observability: Observability)` through its constructor. `findById` selects profile columns with `id = userId` and `deleted_at IS NULL` limited to one row. `update` sets the editable fields plus `updatedAt: sql\`now()\`` and `updatedBy: actorUserId`, filters `id = userId` and `deleted_at IS NULL`, and uses `.returning()`; if no row returns it returns `ok(null)`. Rows are mapped to `Profile` through `Profile.create`; invalid persisted data returns the corresponding domain error. Any thrown database/driver error is caught, logged with sanitized details (error name, message, optional driver code; never SQL parameters or profile values) and returned as `err(new ProfilePersistenceError())`.
- **Rationale:** `now()` keeps timestamps authoritative in the database and avoids adding a `Clock` dependency. Returning `ok(null)` on a vanished row lets the use case report not found without throwing and handles a soft-delete race between read and update. Explicitly selecting/updating only the allowed columns avoids accidentally writing immutable or audit-creation fields. This mirrors the Phase 1.3 `pg-proxy` testing approach.
- **Alternatives considered:**
  - `save(profile)` writing all columns: risks mutating immutable columns and is less clear about audit updates.
  - Injecting `Clock` for `updatedAt`: testable in pure code but redundant with DB timestamps and `created_at`/`updated_at` defaults already set by Postgres.
  - Rethrowing database errors to the use case: would force every application caller to distinguish infrastructure exceptions and breaks the typed `Result` port contract.

### 6. Structured observability split by failure origin

- **Decision:** Both use cases receive `Observability` for domain/not-found/immutable rejections (`warn`) with `feature: "profile"`, `operation: "get_profile" | "update_profile"`, `userId`, `errorCode`, `errorName`, and `errorMessage`. `DrizzleProfileRepository` receives the same `Observability` and logs persistence failures (`error`) with the same fields plus `layer: "repository"` and sanitized driver metadata; the use case returns that persistence error without logging a duplicate. Logs never include email, full name, avatar URL, timezone, or driver parameters. `ImmutableProfileFieldError` logs may include the attempted field name, not its value.
- **Rationale:** Detailed causes are recorded where they are available (the repository catches the driver error), while use cases record domain/application failures once. `userId` acts as a correlation identifier alongside `requestId`; raw field values are excluded to avoid PII/secret leakage and to keep logs safe to ship to future observability backends.
- **Alternatives considered:**
  - Logging only at the use-case layer: loses raw driver detail once the repository maps to a generic error.
  - Logging only at the repository layer: misses validation/not-found failures that never reach Drizzle.
  - Putting driver detail in the returned error message: risks leaking internals to presentation/UI and encourages string matching.

### 7. Synchronous `createProfileContainer()` composition root

- **Decision:** `src/features/profile/infrastructure/profile.container.ts` exports `createProfileContainer()` returning `{ getProfileUseCase, updateProfileUseCase }`, constructing one `DrizzleProfileRepository(db, observability)` and wiring both use cases with the shared `observability` singleton. No async React/Next request APIs are used, so the factory is synchronous. Container tests mock the shared db client module like auth container tests.
- **Rationale:** Matches the architecture rule for feature containers and the `create<Feature>Container()` naming; sync construction is possible because no request-scoped async resource is needed. A single repository instance is shared by both use cases.
- **Alternatives considered:**
  - Making the container async for symmetry with `createAuthContainer()`: unnecessary since it does not touch cookies or Supabase.
  - Module-level singleton use cases: harder to test and violates the documented container factory convention.

## Risks / Trade-offs

- [The shared Drizzle client may bypass RLS depending on `DATABASE_URL` role] -> Repository explicitly scopes every query by `id = userId` and `deleted_at IS NULL`; `userId` must come from server-verified identity in Phase 2.3, never directly from client input.
- [Domain bounds are not yet enforced by database constraints] -> Phase 2.2 can add `CHECK` constraints/migration aligned with these limits; direct privileged writes could still store out-of-bound data until then.
- [Legacy or manually edited rows may fail domain validation when read] -> Repository maps rows through `Profile.create` and returns the typed domain error; observability records it and no silent coercion occurs.
- [No transaction or optimistic concurrency between read and update] -> Update uses a filtered write and returns not found if the row vanished; concurrent edits follow last-write-wins, acceptable for a single-user profile settings flow.
- [Timezone acceptance depends on runtime ICU/timezone data] -> Validate against `Intl.supportedValuesOf("timeZone")` plus an explicit deny list for UTC/Etc/GMT; tests use widely available zones (`America/Montevideo`, `Europe/London`, `Asia/Tokyo`).
- [Driver error messages might contain SQL/constraint names in observability] -> Log only error name/message/optional driver code from the caught exception, never query parameters or profile field values; message text remains internal and is not returned to callers.
- [The existing auth provisioner preserves soft-deleted profiles while profile reads treat them as not found] -> Out of scope to restore/delete; profile operations fail closed as not found and the inconsistency can be revisited if profile soft-delete becomes a real flow.

## Migration Plan

Additive code, tests, and documentation only. No database migration, dependency, route, action, i18n, or configuration change. Update `docs/architecture.md` with a Phase 2.1 profile slice section; after archive mark the Phase 2.1 roadmap items complete. Rollback removes `src/features/profile/`, mirrored unit tests, and reverts the architecture/roadmap docs; no persisted data changes are involved.

## Open Questions

None.
