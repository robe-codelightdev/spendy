# shared-ports Specification

## Purpose

Provides cross-cutting application contracts for observability, feature flags, current time, and exchange rates, along with initial adapters so feature slices remain independent of infrastructure and external services.

## Requirements

### Requirement: Structured observability entries use severity levels

The shared kernel SHALL allow application code to emit `info`, `warn`, and `error` log entries with a message and optional context data. The console adapter SHALL forward each entry to the matching console method without mutating the provided context.

#### Scenario: Emit informational and warning entries

- **WHEN** application code emits an informational or warning entry with a message and context
- **THEN** the console adapter forwards the entry to the matching console level with the message and context

#### Scenario: Emit an error entry

- **WHEN** application code emits an error entry with a message and context containing error details
- **THEN** the console adapter forwards the entry to the console error output with the message and context

### Requirement: Feature flags have explicit defaults and environment overrides

The shared kernel SHALL support the feature flag keys `budgets`, `expenses`, `catalogs`, `profile`, and `multi_currency_snapshot`. Slice flags SHALL default to enabled; `multi_currency_snapshot` SHALL default to disabled. The environment adapter SHALL read `FEATURE_FLAG_<KEY>` variables: exact values `"true"` and `"false"` SHALL override defaults, while absent or other values SHALL fall back to the default.

#### Scenario: Resolve default values

- **WHEN** no environment override is defined
- **THEN** slice flags report enabled and `multi_currency_snapshot` reports disabled

#### Scenario: Override defaults with valid values

- **WHEN** an environment variable is set to `"true"` or `"false"`
- **THEN** the corresponding flag reports the override value

#### Scenario: Ignore invalid environment values

- **WHEN** an environment variable contains a value other than `"true"` or `"false"`
- **THEN** the corresponding flag falls back to its default

### Requirement: Exchange rate lookups are asynchronous and fallible

The shared kernel SHALL expose exchange rate lookups as asynchronous operations returning an explicit result that either carries a rate or an unavailable-rate domain error. The error SHALL expose code `EXCHANGE_RATE_UNAVAILABLE` and extend the native error type. Lookups SHALL use source and target currency codes.

#### Scenario: Asynchronous lookup resolves with an explicit result

- **WHEN** an exchange rate lookup is requested
- **THEN** it returns a promise that resolves to a success or failure result rather than throwing for an unavailable pair

#### Scenario: Unavailable exchange rate error identity

- **WHEN** an exchange rate is unavailable
- **THEN** the failure carries an error instance with code `EXCHANGE_RATE_UNAVAILABLE` and a concrete name and message

### Requirement: Static exchange rates use configured pairs

The static exchange rate adapter SHALL resolve rates from a configured map keyed by `SOURCE:TARGET` currency codes, where a configured value represents units of the target currency per one unit of the source currency. Identical source and target codes SHALL resolve to rate `1`. Pairs absent from the map and non-identical pairs SHALL return an unavailable-rate failure.

#### Scenario: Resolve a configured pair

- **WHEN** a lookup requests a pair present in the configured map, such as `USD` to `UYU` with rate `40.5`
- **THEN** the result succeeds with the configured rate

#### Scenario: Resolve identical currencies

- **WHEN** a lookup requests the same source and target currency code
- **THEN** the result succeeds with rate `1`

#### Scenario: Reject an unconfigured pair

- **WHEN** a lookup requests a non-identical pair absent from the configured map
- **THEN** the result fails with an unavailable exchange rate error

### Requirement: Current time is provided by a clock contract

The shared kernel SHALL provide a clock contract returning the current instant as a date value, and a system clock adapter that returns the system's current instant.

#### Scenario: Read the system current instant

- **WHEN** the system clock is queried
- **THEN** it returns the current system date instant
