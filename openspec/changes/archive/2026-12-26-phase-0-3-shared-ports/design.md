# Design

## Context

See `proposal.md` for motivation and `specs/shared-ports/spec.md` for behavior requirements. Phase 0.2 established the dependency-free shared domain kernel in `src/shared/domain/`. No application ports or shared infrastructure adapters exist yet. Following the dependency rules in `docs/architecture.md`, ports belong under `src/shared/application/ports/` and concrete adapters under `src/shared/infrastructure/`, with mirrored Vitest tests under `tests/unit/shared/`.

## Goals / Non-Goals

**Goals:**

- Define minimal, infrastructure-agnostic port contracts that feature slices can depend on.
- Provide usable initial adapters with deterministic, unit-testable behavior.
- Keep adapters aligned with `docs/coding-conventions.md`: kebab-case role suffixes, one primary class/interface per file, explicit imports, and no barrel files.
- Ensure expected failures use `Result` and typed `DomainError` subclasses rather than thrown exceptions.

**Non-Goals:**

- Wiring the ports into feature slices, entry boundaries, or a composition root; that happens in later phases.
- Remote feature flag providers, Sentry/Axiom logging, real exchange rate network calls, or timezone conversion in `Clock`.
- Persisting or caching exchange rates, inverse-rate derivation, or validation of configured static rates.
- Environment variable documentation or `.env.example` updates before features consume flags.

## Decisions

- **Layout**:
  - Ports: `src/shared/application/ports/observability.port.ts` (`Observability`), `feature-flags.port.ts` (`FeatureFlags`), `feature-flag-key.ts` (`FeatureFlagKey` and its runtime key list), `clock.port.ts` (`Clock`), and `exchange-rate-provider.port.ts` (`ExchangeRateProvider`).
  - Domain error: `src/shared/domain/exchange-rate-unavailable.error.ts` (`ExchangeRateUnavailableError`, code `EXCHANGE_RATE_UNAVAILABLE`).
  - Adapters: `src/shared/infrastructure/observability/console-observability.ts`, `feature-flags/env-feature-flags.ts`, `exchange-rates/static-exchange-rate-provider.ts`, and `clock/system-clock.ts`.
  - `FeatureFlagKey` is a union derived from a readonly key tuple covering `budgets`, `expenses`, `catalogs`, `profile`, and `multi_currency_snapshot`, preventing drift between runtime keys and types.
- **Observability**: methods are synchronous `void` functions `info`, `warn`, and `error`, all accepting `(message: string, context?: Record<string, unknown>)`. Error details travel inside `context` (for example `{ error }`) so future adapters can map one consistent shape to Sentry/Axiom without a separate overload. `ConsoleObservability` accepts an optional `Pick<Console, "info" | "warn" | "error">` target defaulting to `console` so unit tests inject spies without global patching; it forwards the message and optional context unchanged to the matching console method.
- **Feature flags**: `FeatureFlags.isEnabled(flag: FeatureFlagKey): boolean` is synchronous because the initial adapter reads in-memory environment values. A Promise-based contract was rejected to keep entry-boundary checks simple; a future remote provider would justify an interface revision. `EnvFeatureFlags` accepts an injectable environment record defaulting to `process.env`, maps flag keys to `FEATURE_FLAG_<KEY>` in upper snake case, and uses an exhaustive typed defaults map: slice flags `true`, `multi_currency_snapshot` `false`. Exact `"true"`/`"false"` values override defaults; any other value falls back to the default.
- **Exchange rates**: `ExchangeRateProvider.getRate(sourceCurrencyCode, targetCurrencyCode)` returns `Promise<Result<number, ExchangeRateUnavailableError>>`. It is Promise-based so a replacement remote provider can perform network I/O without changing the port, and `Result`-based so expected failures such as unsupported pairs do not throw. `StaticExchangeRateProvider` accepts a readonly record keyed by `"SOURCE:TARGET"` (for example `"USD:UYU": 40.5`), snapshots entries into a `Map` to avoid external mutation, resolves identical source/target codes to `ok(1)` before map lookup, returns `ok(rate)` for configured pairs, and returns `err(new ExchangeRateUnavailableError(...))` for missing or non-identical unconfigured pairs. Inverse pairs are not derived automatically.
- **Clock**: `Clock.now(): Date` returns the current instant; it deliberately has no timezone logic because timezone-aware period derivation belongs to feature/domain code using `profile.timezone`. `SystemClock` returns a fresh `new Date()` on each call. Tests use Vitest fake timers to pin system time.
- **Domain error**: `ExchangeRateUnavailableError extends DomainError` follows the existing concrete error pattern with `name` derived from `new.target.name` and a default message, allowing adapters to provide a pair-specific message when useful.
- **Testing**: mirrored suites cover `ExchangeRateUnavailableError` identity in `tests/unit/shared/domain/exchange-rate-unavailable.error.test.ts`, plus adapter suites in `tests/unit/shared/infrastructure/{observability,feature-flags,exchange-rates,clock}/`. Port files are type contracts and need no direct tests beyond compilation.

## Risks / Trade-offs

- [Environment flags are read from `process.env`] -> `EnvFeatureFlags` is intended for server-side entry boundaries; values are read on each call and an injected environment record keeps tests deterministic.
- [Synchronous feature flag contract cannot fetch remote flags] -> Acceptable for the current slice kill switches and temporary release flag; revisit the port if a remote provider is introduced.
- [Static exchange rates can be stale or omit pairs] -> Missing pairs return an explicit `ExchangeRateUnavailableError`; the adapter is temporary and gated by `multi_currency_snapshot`, replaced by a real provider in Phase 8.
- [Runtime flag overrides are plain strings] -> Only exact `"true"`/`"false"` apply; mistyped values preserve the documented default instead of silently changing behavior.
- [Clock values are not timezone-aware] -> Consumers must combine the instant with the user's configured timezone; this is intentional to keep the port minimal.

## Migration Plan

Additive source, test, and documentation files only. No database, API, dependency, or deployment migration. Rollback removes `src/shared/application/ports/`, the new shared infrastructure directories, `src/shared/domain/exchange-rate-unavailable.error.ts`, and their mirrored tests.

## Open Questions

None.
