# Tasks

## 1. Domain error taxonomy

- [x] 1.1 Add `src/features/auth/domain/base-currency-unavailable.error.ts` with `BaseCurrencyUnavailableError` (`code = "BASE_CURRENCY_UNAVAILABLE"`) extending `ProfileProvisioningError`, and widen `ProfileProvisioningError.code` to `string`; verify `pnpm typecheck` passes.
- [x] 1.2 Add `tests/unit/features/auth/domain/base-currency-unavailable.error.test.ts` covering class identity, stable code, and `ProfileProvisioningError` inheritance, and verify the existing profile-provisioning error test still passes with `pnpm test:unit tests/unit/features/auth/domain`.

## 2. Drizzle profile provisioner

- [x] 2.1 Export `type Database = typeof db` from `src/shared/infrastructure/db/client.ts`; verify `pnpm typecheck` passes.
- [x] 2.2 Implement `src/features/auth/infrastructure/drizzle-profile-provisioner.ts` with constructor-injected `Database`, existing-profile short-circuit, active `UYU` lookup, explicit default profile insert with `ON CONFLICT (id) DO NOTHING`, and typed error mapping (`BaseCurrencyUnavailableError` for missing active `UYU`, `ProfileProvisioningError` for database failures); verify `pnpm lint` and `pnpm typecheck` pass.
- [x] 2.3 Add `tests/unit/features/auth/infrastructure/drizzle-profile-provisioner.test.ts` using `drizzle-orm/pg-proxy` to cover existing profile preserved, new profile defaults and audit fields, conflict-safe insert, missing/soft-deleted `UYU` distinct error, existing profile with unavailable currency, and unexpected database failure; verify `pnpm test:unit tests/unit/features/auth/infrastructure/drizzle-profile-provisioner.test.ts` passes.

## 3. Auth container wiring and documentation

- [x] 3.1 Update `src/features/auth/infrastructure/auth.container.ts` to construct `DrizzleProfileProvisioner` with the shared `db` client and wire `LoginWithPasswordUseCase` and `CompleteAuthCallbackUseCase` alongside the existing four use cases; verify `pnpm typecheck` passes.
- [x] 3.2 Update `tests/unit/features/auth/infrastructure/auth.container.test.ts` to mock `@/shared/infrastructure/db/client` and verify the six use-case keys plus login and callback wiring through the profile provisioner while preserving fresh Supabase client behavior; verify `pnpm test:unit tests/unit/features/auth/infrastructure/auth.container.test.ts` passes.
- [x] 3.3 Update `docs/architecture.md` to revise the Phase 1.2 container note and document the Phase 1.3 Drizzle provisioner and six-use-case container wiring; verify the section names the provisioner, the `Database` injection seam, and the six use cases.

## 4. Verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` and verify all pass for the completed change.

## Workflow follow-up

- Archive the change with `openspec archive phase-1-3-initial-profile` after implementation and review are complete.
- After archive, mark the Phase 1.3 items complete in `docs/implementation-roadmap.md`.
