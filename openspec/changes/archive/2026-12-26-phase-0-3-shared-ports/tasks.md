# Tasks

## 1. Ports and Exchange Rate Error

- [x] 1.1 Add `src/shared/domain/exchange-rate-unavailable.error.ts` with `ExchangeRateUnavailableError` (`code = "EXCHANGE_RATE_UNAVAILABLE"`) and `tests/unit/shared/domain/exchange-rate-unavailable.error.test.ts`; verify `pnpm exec vitest run tests/unit/shared/domain/exchange-rate-unavailable.error.test.ts` covers `Error`/`DomainError` inheritance, concrete `name`, stable `code`, and message
- [x] 1.2 Add `src/shared/application/ports/observability.port.ts`, `feature-flags.port.ts`, `feature-flag-key.ts`, `clock.port.ts`, and `exchange-rate-provider.port.ts`; verify `pnpm typecheck` passes and the feature flag key list includes `budgets`, `expenses`, `catalogs`, `profile`, and `multi_currency_snapshot`

## 2. Initial Adapters

- [x] 2.1 Implement `ConsoleObservability` in `src/shared/infrastructure/observability/console-observability.ts` with injectable console target and `info`/`warn`/`error` forwarding; verify `tests/unit/shared/infrastructure/observability/console-observability.test.ts` covers each severity, message, optional context, and context preservation
- [x] 2.2 Implement `EnvFeatureFlags` in `src/shared/infrastructure/feature-flags/env-feature-flags.ts` reading `FEATURE_FLAG_<KEY>` from an injectable environment record; verify `tests/unit/shared/infrastructure/feature-flags/env-feature-flags.test.ts` covers slice defaults, `multi_currency_snapshot` default, exact `"true"`/`"false"` overrides, and invalid value fallback
- [x] 2.3 Implement `StaticExchangeRateProvider` in `src/shared/infrastructure/exchange-rates/static-exchange-rate-provider.ts` with a static `SOURCE:TARGET` rate map; verify `tests/unit/shared/infrastructure/exchange-rates/static-exchange-rate-provider.test.ts` covers asynchronous configured pair resolution, identical-currency rate `1`, missing pair failure with `EXCHANGE_RATE_UNAVAILABLE`, and isolation from later mutations of the input map
- [x] 2.4 Implement `SystemClock` in `src/shared/infrastructure/clock/system-clock.ts` returning the current system date; verify `tests/unit/shared/infrastructure/clock/system-clock.test.ts` pins time with fake timers and observes the simulated instant via `now()`
- [x] 2.5 Update `docs/architecture.md` to list the `exchange-rates/` and `clock/` shared infrastructure directories and verify the tree reflects the implemented adapter paths

## 3. Verification

- [x] 3.1 Inspect `src/shared/application/ports`, `src/shared/domain`, and new `src/shared/infrastructure` directories for correct dependency direction, explicit imports, one primary class/interface per file, and no barrel files, and confirm mirrored tests under `tests/unit/shared/`; verify `pnpm lint` passes
- [x] 3.2 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all commands exit 0 with the shared-ports suites passing

## Workflow follow-up

- Archive the change after review and verification are satisfied.
- Mark the Phase 0.3 items complete in `docs/implementation-roadmap.md` once the change is archived.
