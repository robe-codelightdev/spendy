# Proposal

## Why

Phase 1 created profiles on first sign-in and stores user preferences in `profiles`, but there is no `profile` feature slice that can read or update them safely. Phase 2.1 establishes the profile domain model, repository port, use cases, and Drizzle adapter that the settings screen, base-currency immutability migration, avatar upload, and persisted preferences depend on.

## What Changes

- Add the `src/features/profile` feature slice with a pure domain layer:
  - `Profile` entity with validated fields and bounds (`id`, `email`, `fullName`, `avatarUrl`, `theme`, `locale`, `timezone`, `baseCurrencyId`).
  - Allowed `theme` (`light`/`dark`) and `locale` (`es`/`en`) values, geographic IANA `timezone` validation (excluding `UTC`, `Etc/*`, and fixed-offset values), and field length/format bounds.
  - Immutable `id`, `email`, `baseCurrencyId` (and read-only `avatarUrl` for this phase) with an explicit typed rejection when an update attempts to change an immutable field.
- Add the `ProfileRepository` port, `GetProfile` and `UpdateProfile` use cases with DTOs, and typed `Result` failures:
  - Use cases accept a server-verified `userId` in their input; they do not read cookies or sessions.
  - Both operations ignore soft-deleted profiles (`deleted_at IS NOT NULL`).
  - `UpdateProfile` only changes `fullName`, `theme`, `locale`, and `timezone`, and returns the updated profile.
- Add `DrizzleProfileRepository` over the injected Drizzle `Database`:
  - `findById` scoped by id and `deleted_at IS NULL`.
  - `update` persists editable fields plus `updated_at` and `updated_by` audit columns, returns the updated row, and filters soft-deleted rows.
  - Unexpected database errors are caught, logged with sanitized details through `Observability`, and returned as a generic persistence error.
- Add synchronous `createProfileContainer()` wiring the repository and use cases with the shared Drizzle client and `Observability`.
- Add structured observability for profile failures (feature, operation, `userId`, error code/name/message, and layer), logging detailed causes only to observability and never field values; user-safe error mapping is deferred to the Phase 2.3 presentation layer.
- Add unit tests for profile domain rules, typed errors, timezone validation, use cases with in-memory fakes, Drizzle repository behavior with `drizzle-orm/pg-proxy`, and container wiring.
- Update `docs/architecture.md` with the profile feature slice documentation.

## Capabilities

### New Capabilities

- `profile`: Profile domain model, validated preferences and field bounds, immutable fields, profile read/update use cases, Drizzle repository with audit and soft-delete handling, typed result failures, and profile observability.

### Modified Capabilities

None.

## Impact

- Affected code: new `src/features/profile/{domain,application,infrastructure}/` files, mirrored `tests/unit/features/profile/` tests, and `docs/architecture.md`.
- Dependencies: no new packages; reuses `drizzle-orm`, the shared `Database` client, `Result`, `DomainError`, and `Observability`.
- No changes to the database schema, migrations, auth slice/provisioner, routes, Server Actions, UI, i18n catalogs, feature flags, or start-up configuration. Base-currency database immutability lands in Phase 2.2, settings UI in 2.3, and avatar persistence in 2.4.
