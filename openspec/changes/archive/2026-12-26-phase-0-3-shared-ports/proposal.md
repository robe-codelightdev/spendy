# Proposal

## Why

Cross-cutting concerns such as logging, feature flags, current time, and exchange rates must be consumed through ports so application code stays decoupled from Next.js, Supabase, environment access, and third-party services. Providing initial adapters now makes these ports usable and testable while allowing later replacements such as Sentry/Axiom observability or a real exchange rate service without changing application call sites.

## What Changes

- Add output ports under `src/shared/application/ports/`: `Observability`, `FeatureFlags` with `FeatureFlagKey`, `Clock`, and `ExchangeRateProvider`.
- Add the `ExchangeRateUnavailableError` domain error with stable code `EXCHANGE_RATE_UNAVAILABLE` for unavailable exchange rate pairs.
- Add the initial `ConsoleObservability` adapter that forwards structured log entries to the console.
- Add the initial `EnvFeatureFlags` adapter that resolves `FEATURE_FLAG_<KEY>` environment variables with per-flag defaults: feature slice flags default enabled, `multi_currency_snapshot` defaults disabled, and only `"true"`/`"false"` override the default.
- Add the initial `StaticExchangeRateProvider` adapter configured with a static map of currency pairs (for example `"USD:UYU": 40.5`), returning rate `1` for identical currencies and an `ExchangeRateUnavailableError` failure for unconfigured pairs.
- Add the initial `SystemClock` adapter returning the current system instant.
- Add mirrored Vitest unit tests covering logging levels and context forwarding, feature flag defaults and overrides, exchange rate resolution and missing pairs, and clock output.
- Add no runtime dependencies; the new exchange rate error follows the existing shared-kernel error conventions.

## Capabilities

### New Capabilities

- `shared-ports`: cross-cutting application contracts for observability, feature flags, time, and exchange rates, together with their initial environment, console, static, and system adapters.

### Modified Capabilities

None.

## Impact

- Affected code: new files under `src/shared/application/ports/`, `src/shared/domain/`, and `src/shared/infrastructure/`, plus mirrored tests under `tests/unit/shared/`.
- No database schema, API route, UI, dependency, or configuration migration changes.
- Feature slices can depend on these ports without importing concrete infrastructure or external libraries.
