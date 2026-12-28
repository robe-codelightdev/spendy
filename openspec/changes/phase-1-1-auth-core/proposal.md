# Proposal

## Why

Phase 1 introduces authentication, but the `auth` feature slice currently has no domain model, ports, or use cases. Defining the infrastructure-agnostic core first keeps Supabase, Next.js, and route concerns out of application logic and lets sign-in, recovery, logout, callback, profile provisioning, and guarded-session behavior be verified with fast unit tests before any UI or Supabase adapter is added.

## What Changes

- Add the `auth` feature core under `src/features/auth/domain/` and `src/features/auth/application/`.
- Add auth domain types and errors for a validated authenticated user and expected auth failures represented with the shared `Result` type.
- Add the `AuthGateway` output port covering password sign-in, password recovery email request, password update, sign-out, auth code exchange, and server-verified current-user lookup.
- Add the `ProfileProvisioner` output port for idempotent initial profile creation after successful authentication.
- Add DTOs and use cases for login, password recovery, password update, logout, auth callback completion, and authenticated-user lookup.
- Orchestrate initial profile provisioning from the login and auth callback use cases after authentication succeeds.
- Add mirrored Vitest unit tests using in-memory port fakes, covering success paths, failure propagation, and call ordering.
- Update `docs/architecture.md` to document the auth feature core boundaries.

## Capabilities

### New Capabilities

- `auth`: infrastructure-agnostic authentication domain contracts, ports, and application use cases for login, password recovery, password update, logout, auth callback completion, authenticated-user verification, and initial profile provisioning on sign-in.

### Modified Capabilities

None.

## Impact

- Affected code: new files under `src/features/auth/domain/` and `src/features/auth/application/`, mirrored tests under `tests/unit/features/auth/`, and `docs/architecture.md`.
- Dependencies: no new packages; uses existing shared `Result` and `DomainError` primitives.
- No Supabase adapter, Next.js routes, Server Actions, UI, database, or i18n changes in this unit; those land in Phase 1.2–1.6.
