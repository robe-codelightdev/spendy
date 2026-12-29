# Design

## Context

See `proposal.md` for motivation. Phase 1.1 defined `ProfileProvisioner` and the login and callback use cases already invoke it after successful authentication. Phase 1.2 established the auth infrastructure patterns: adapters receive their external client through the constructor, adapters map failures to typed `Result` errors without throwing, and `createAuthContainer()` is the request-scoped composition root.

Existing constraints that shape the approach:

- `domain/` has zero external imports; `application/` depends only on auth domain and shared contracts.
- `profiles` requires `id` (same UUID as `auth.users.id`), `email`, `base_currency_id`, and required `created_by`/`updated_by` audit actors; `theme`, `locale`, and `timezone` have database defaults.
- `currencies` is seeded with `UYU` and `USD`, but ids are generated UUIDs, so the provisioner must resolve `UYU` by `code`; a currency is active only while `deleted_at IS NULL`.
- `src/shared/infrastructure/db/client.ts` creates the `postgres`/Drizzle client eagerly at module import and throws when `DATABASE_URL` is missing.
- Unit tests run in CI without a database or `DATABASE_URL`.

## Goals / Non-Goals

**Goals:**

- Implement idempotent initial profile provisioning over the existing Drizzle schema and database client.
- Keep provisioning failures expressible through the existing `ProfileProvisioner` contract without changing ports or use cases.
- Keep the adapter unit-testable against real Drizzle query building without a database or network access.
- Wire login and callback completion into the auth container alongside the existing four use cases.

**Non-Goals:**

- Profile reads/updates, settings screens, or restoring soft-deleted profiles (Phase 2).
- Default categories/payment methods seeding (Phase 3).
- Auth callback route, login UI, Server Actions, i18n, or protected layout (Phase 1.4-1.6).
- Transactions, new migrations, schema changes, or new dependencies.

## Decisions

### 1. Check for an existing profile before resolving the currency and inserting

- **Decision:** `DrizzleProfileProvisioner.ensureInitialProfile` runs: (1) select the profile by `id`; if found, return `ok(undefined)` immediately; (2) select the active `UYU` currency (`code = 'UYU'` and `deleted_at IS NULL`); if missing, return `err(new BaseCurrencyUnavailableError())`; (3) insert the profile with `ON CONFLICT (id) DO NOTHING`; return `ok(undefined)` unless a database error is thrown.
- **Rationale:** Provisioning runs on every sign-in, not only on first creation. Checking the profile first guarantees repeated provisioning succeeds even if `UYU` is later soft-deleted, satisfying the idempotency requirement. `ON CONFLICT (id) DO NOTHING` makes concurrent first sign-ins safe without a prior locking read.
- **Alternatives considered:**
  - Always resolve `UYU` then insert with `ON CONFLICT DO NOTHING`: simpler flow, but an existing user's sign-in could fail when `UYU` becomes unavailable, contradicting the idempotency contract.
  - Single `INSERT ... SELECT ... ON CONFLICT DO NOTHING RETURNING id` with a fallback profile-existence check when no row returns: fewer queries for a new profile, but distinguishing "already existed" from "currency missing" is less readable and harder to test.
  - Wrapping the flow in a transaction: unnecessary for a single write with conflict handling and conflicts with `pg-proxy` (no transaction support in tests).

### 2. Set profile defaults explicitly in the insert

- **Decision:** The insert sets `id`, `email`, `fullName: null`, `avatarUrl: null`, `theme: "light"`, `locale: "es"`, `timezone: "America/Montevideo"`, `baseCurrencyId` from the resolved `UYU` row, and `createdBy`/`updatedBy` to the user id. Timestamp columns and `deletedAt`/`deletedBy` rely on database defaults and nullability.
- **Rationale:** Makes the provisioning policy visible and directly assertable in unit tests while the schema defaults remain a safety net.
- **Alternatives considered:**
  - Rely only on database defaults for `theme`, `locale`, and `timezone`: less duplication, but hides required initial settings from tests and from the provisioning code.

### 3. Represent missing base currency as a `ProfileProvisioningError` subclass

- **Decision:** Add `BaseCurrencyUnavailableError` (`base-currency-unavailable.error.ts`, code `BASE_CURRENCY_UNAVAILABLE`) extending `ProfileProvisioningError`, and widen `ProfileProvisioningError.code` from a literal to `string` so the subclass can override it. Missing active `UYU` returns this subclass; other database or unexpected failures return `ProfileProvisioningError` with its default code and a non-sensitive message. Both are returned via `Result`, never thrown.
- **Rationale:** Follows the Phase 1.2 precedent (`WeakPasswordError`/`SamePasswordError` extending `AuthenticationFailedError`): existing ports and use cases keep their contract while callers, tests, and future observability can distinguish causes by `code`/`instanceof`.
- **Alternatives considered:**
  - Single `ProfileProvisioningError` distinguished only by message: not machine-readable or type-safe.
  - A `reason` field on `ProfileProvisioningError`: rejected in Phase 1.2 as less type-safe and inconsistent with the concrete-error convention.

### 4. Inject the Drizzle database through the constructor and test with `pg-proxy`

- **Decision:** Export `type Database = typeof db` from `src/shared/infrastructure/db/client.ts`. `DrizzleProfileProvisioner` receives `db: Database` in its constructor and imports the type with `import type` so importing the adapter has no runtime dependency on the eager client module. `createAuthContainer()` passes the shared `db` singleton in production. Provisioner tests build an in-memory database with `drizzle-orm/pg-proxy` (`drizzle(callback, { schema })`), capture SQL and parameters, and return canned rows; the test casts the proxy database to `Database` as gateway tests cast fake Supabase clients. Container tests mock both `@/shared/infrastructure/supabase/server-client` and `@/shared/infrastructure/db/client`.
- **Rationale:** Constructor injection matches the gateway pattern and makes adapted behavior testable without side effects from `DATABASE_URL`. `pg-proxy` ships with the installed `drizzle-orm` package, requires no new dependency or database, executes the real Drizzle query builder, and verifies the generated SQL, conflict clause, and bound parameters instead of brittle fluent-chain mocks.
- **Alternatives considered:**
  - Hand-written fake `db` with `vi.fn` chainable builders: tightly coupled to query method order and does not validate generated SQL.
  - Real database or test container in unit tests: adds infrastructure and `DATABASE_URL` requirements to CI that the current unit suite does not have.
  - Importing `db` directly inside the provisioner: hides the dependency, complicates tests, and triggers `DATABASE_URL` validation on module import.

### 5. Extend the request-scoped auth container with login and callback use cases

- **Decision:** `createAuthContainer()` constructs one `DrizzleProfileProvisioner(db)` and one `SupabaseAuthGateway`, then returns `getAuthenticatedUserUseCase`, `logoutUseCase`, `requestPasswordResetUseCase`, `updatePasswordUseCase`, `loginWithPasswordUseCase`, and `completeAuthCallbackUseCase`. Login and callback share the same gateway and provisioner instances; the Supabase server client remains fresh per container call while the Drizzle client is the existing shared singleton.
- **Rationale:** Completes the wiring deferred from Phase 1.2 without temporary stubs, and keeps presentation code depending on a single composition root.
- **Alternatives considered:**
  - Constructing the provisioner or db client in the callback route: violates the container composition-root rule and duplicates wiring for login.

## Risks / Trade-offs

- [A currency could be soft-deleted between the active `UYU` lookup and the profile insert] -> The row still exists so the FK remains valid; accepting a just-deactivated currency for that rare race is acceptable for MVP without locking or a transaction.
- [A soft-deleted existing profile is preserved and reported as success, leaving the user without an active profile] -> Matches the "preserve existing profile" contract; restoring or recreating profiles is out of scope and can be addressed in Phase 2 if needed.
- [The shared Drizzle client connects with a privileged `DATABASE_URL` role and bypasses RLS] -> Provisioning is only invoked from use cases that pass the server-verified `AuthUser` identity; never expose raw provisioning input to client requests.
- [`pg-proxy` does not support transactions] -> Provisioning uses a single write with `ON CONFLICT`; if it later becomes transactional, tests must switch to a transaction-capable seam such as a real database integration test.
- [Widening `ProfileProvisioningError.code` to `string` weakens literal typing on the base error] -> The new concrete subclass and existing default keep stable values, and tests assert both codes.
- [Container tests must mock the db client module to avoid `DATABASE_URL` validation] -> Documented in the test setup and consistent with the existing `server-client` mock pattern.

## Migration Plan

Additive source, test, and documentation changes only. No database migration, dependency, route, or configuration change. Update `docs/architecture.md` by revising the Phase 1.2 container note and adding a Phase 1.3 section. Rollback removes the new provisioner and error files, their tests, and reverts the container, `Database` type export, error base typing, spec, and docs changes.

## Open Questions

None.
