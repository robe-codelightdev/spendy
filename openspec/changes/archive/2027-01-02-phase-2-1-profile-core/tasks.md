# Tasks

## 1. Profile domain errors

- [x] 1.1 Add the concrete profile domain errors under `src/features/profile/domain/`: `InvalidProfileError` (`INVALID_PROFILE`), `InvalidProfileThemeError` (`INVALID_PROFILE_THEME`), `InvalidProfileLocaleError` (`INVALID_PROFILE_LOCALE`), `InvalidProfileTimezoneError` (`INVALID_PROFILE_TIMEZONE`), `ImmutableProfileFieldError` (`IMMUTABLE_PROFILE_FIELD`), `ProfileNotFoundError` (`PROFILE_NOT_FOUND`), and `ProfilePersistenceError` (`PROFILE_PERSISTENCE_FAILED`), all extending `DomainError` with non-sensitive messages and optional immutable field name; verify `pnpm typecheck` passes.
- [x] 1.2 Add mirrored unit tests under `tests/unit/features/profile/domain/` covering class identity, `DomainError` inheritance, stable codes, generic persistence message, and immutable field naming; verify `pnpm test:unit tests/unit/features/profile/domain` passes.

## 2. Profile domain model

- [x] 2.1 Implement `src/features/profile/domain/timezone.vo.ts` with a `Timezone` value object validating trimmed non-empty timezones up to 64 characters against `Intl.supportedValuesOf("timeZone")` and explicitly rejecting `UTC`, `Etc/*`, `GMT`, and fixed-offset values; add `tests/unit/features/profile/domain/timezone.vo.test.ts` covering accepted geographic zones (`America/Montevideo`, `Europe/London`, `Asia/Tokyo`) and rejected UTC/Etc/GMT/offset/empty/unknown/overlong values; verify `pnpm test:unit tests/unit/features/profile/domain/timezone.vo.test.ts` passes.
- [x] 2.2 Implement `src/features/profile/domain/profile.entity.ts` with immutable `Profile` fields (`id`, `email`, `fullName`, `avatarUrl`, `theme`, `locale`, `timezone`, `baseCurrencyId`), supported theme/locale literals, `Profile.create()` validating UUIDs, email (max 254), trimmed fullName normalization and max 120, avatarUrl normalization/max 2048/http(s) URL, and timezone via `Timezone`, plus `update()` restricted to editable fields with a runtime guard rejecting immutable/read-only keys (`id`, `email`, `baseCurrencyId`, `avatarUrl`); verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 2.3 Add `tests/unit/features/profile/domain/profile.entity.test.ts` covering valid creation, fullName trimming/empty-to-null/bound, email/id/baseCurrencyId/avatarUrl validation, theme and locale acceptance/rejection, timezone delegation, successful updates preserving immutable fields, and immutable/read-only mutation rejection without changing the original profile; verify `pnpm test:unit tests/unit/features/profile/domain/profile.entity.test.ts` passes.

## 3. Profile application layer

- [x] 3.1 Add `src/features/profile/application/ports/profile.repository.port.ts` defining `ProfileRepository` with `findById(userId)` and `update(...)` returning typed `Result` values for active profiles (including input types and persistence/domain error union); verify `pnpm typecheck` passes.
- [x] 3.2 Add `src/features/profile/application/dtos/get-profile.dto.ts` and `update-profile.dto.ts` with `userId` inputs, editable update fields (`fullName`, `theme`, `locale`, `timezone`), and plain profile output record excluding audit timestamps; verify `pnpm typecheck` passes.
- [x] 3.3 Implement `src/features/profile/application/use-cases/get-profile.use-case.ts` reading the active profile through `ProfileRepository`, mapping missing/soft-deleted profiles to `ProfileNotFoundError`, returning the profile DTO, and logging domain/not-found failures through `Observability` with feature, operation, `userId`, and error metadata; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 3.4 Implement `src/features/profile/application/use-cases/update-profile.use-case.ts` with a pre-repository runtime guard rejecting immutable/read-only input keys with `ImmutableProfileFieldError`, loading the active profile, applying `Profile.update()`, persisting only when editable changes exist, mapping vanished profiles to `ProfileNotFoundError`, returning the updated profile DTO, and logging immutable/domain/not-found failures without field values or duplicate persistence logs; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 3.5 Add in-memory fakes (`FakeProfileRepository`, `FakeObservability`) and `tests/unit/features/profile/application/use-cases/get-profile.use-case.test.ts` and `update-profile.use-case.test.ts` covering success, not found, soft-deleted behavior, validation errors, immutable-key rejection before repository access, persistence error pass-through without duplicate logging, and log entries containing `userId`/error metadata but no email, full name, avatar URL, or timezone values; verify `pnpm test:unit tests/unit/features/profile/application` passes.

## 4. Profile infrastructure, container, and documentation

- [x] 4.1 Implement `src/features/profile/infrastructure/drizzle-profile.repository.ts` over constructor-injected `Database` and `Observability`: `findById` filters id and `deleted_at IS NULL` with limit 1; `update` sets editable fields, `updated_at` via `sql\`now()\``, and `updated_by` to the actor id, filters id and `deleted_at IS NULL`, returns `.returning()` mapped through `Profile.create` (or `ok(null)` when no row returns); catches unexpected database errors, logs sanitized driver details without parameters/field values, and returns `ProfilePersistenceError`; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 4.2 Add `tests/unit/features/profile/infrastructure/drizzle-profile.repository.test.ts` using `drizzle-orm/pg-proxy` and a fake observability covering active-only select filters/limit, update SQL and bound audit actor/editable parameters, `now()` audit timestamp, returned profile mapping, unchanged immutable columns, missing/soft-deleted rows, invalid persisted data mapping to domain errors, and thrown database failure mapping/logging; verify `pnpm test:unit tests/unit/features/profile/infrastructure/drizzle-profile.repository.test.ts` passes.
- [x] 4.3 Implement `src/features/profile/infrastructure/profile.container.ts` exporting synchronous `createProfileContainer()` that constructs one `DrizzleProfileRepository(db, observability)` and wires `getProfileUseCase` and `updateProfileUseCase` with shared observability; verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 4.4 Add `tests/unit/features/profile/infrastructure/profile.container.test.ts` mocking the shared db client module and verifying both profile use cases are exposed synchronously and execute through the Drizzle repository without reading auth sessions or cookies; verify `pnpm test:unit tests/unit/features/profile/infrastructure/profile.container.test.ts` passes.
- [x] 4.5 Update `docs/architecture.md` with a Phase 2.1 profile slice section documenting the domain model/errors, use cases and `userId` contract, Drizzle repository audit/soft-delete behavior, observability rules, and synchronous `createProfileContainer()`; verify documented paths and names match the implemented files.

## 5. Integration Verification

- [x] 5.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` and verify all pass.
- [x] 5.2 Review the final diff to confirm only the new `src/features/profile` slice, mirrored tests, and architecture documentation changed, with no database schema/migration, auth slice, route, Server Action, UI, i18n, feature flag, or dependency modifications.

## Workflow follow-up

- Archive `phase-2-1-profile-core` after implementation and review are complete.
- After archive, sync the `profile` capability spec and mark the Phase 2.1 items complete in `docs/implementation-roadmap.md`.
