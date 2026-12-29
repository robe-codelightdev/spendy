# Proposal

## Why

Phase 1.1 introduced the `ProfileProvisioner` port and the use cases that call it on sign-in and auth callback completion, but no adapter exists yet and the auth container wires only the four gateway-only use cases. Implementing Drizzle-based initial profile provisioning and wiring it into the container completes the profile-creation step of the auth flow and unlocks the auth callback route and login flow in Phase 1.4-1.5.

## What Changes

- Add `DrizzleProfileProvisioner` under `src/features/auth/infrastructure/` implementing `ProfileProvisioner` over an injected Drizzle database handle:
  - return success without modifying the existing profile when the user already has one;
  - resolve the active (`deleted_at IS NULL`) `UYU` base currency before creating a new profile;
  - insert the initial profile with explicit default settings (`theme` `light`, `locale` `es`, `timezone` `America/Montevideo`, null full name and avatar, `UYU` base currency, audit actors set to the user id) using `ON CONFLICT (id) DO NOTHING` for idempotency;
  - return typed `Result` failures, mapping missing active `UYU` to a distinct error and other database failures to `ProfileProvisioningError`.
- Extend the auth domain error taxonomy with `BaseCurrencyUnavailableError` (`BASE_CURRENCY_UNAVAILABLE`) extending `ProfileProvisioningError`, widening `ProfileProvisioningError.code` to `string` so subclasses can carry stable codes without changing use-case contracts.
- Export a `Database` type from `src/shared/infrastructure/db/client.ts` so infrastructure adapters can receive the Drizzle client without runtime imports of the client module.
- Extend `createAuthContainer()` to construct `DrizzleProfileProvisioner` with the shared Drizzle database client and wire `LoginWithPasswordUseCase` and `CompleteAuthCallbackUseCase` alongside the existing use cases.
- Add unit tests for the new error, provisioner behavior, and container wiring, using `drizzle-orm/pg-proxy` to exercise real Drizzle queries in memory and mocking the db client module in container tests.
- Update `docs/architecture.md` with the Phase 1.3 provisioner and container wiring.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: Add requirements for Drizzle initial profile provisioning behavior and base-currency error identity, and update the request-scoped auth container requirement to include login and callback use cases wired through the profile provisioner.

## Impact

- Affected code: `src/features/auth/domain/` (new error, widened base error code), `src/features/auth/infrastructure/` (new provisioner, updated container), `src/shared/infrastructure/db/client.ts` (type export), mirrored Vitest tests under `tests/unit/features/auth/`, and `docs/architecture.md`.
- Dependencies: no new packages; uses installed `drizzle-orm` (including its `pg-proxy` driver in tests) and the existing Drizzle client.
- No changes to routes, Server Actions, UI, i18n catalogs, database schema/migrations, auth ports, or use-case contracts.
