# shared-kernel Specification

## Purpose

Provides dependency-free domain primitives shared by all feature slices: explicit operation results, typed domain errors, exact integer-cent monetary values, and validated calendar periods.

## Requirements

### Requirement: Fallible operations return explicit results

The shared kernel SHALL represent fallible domain operations as explicit results that carry either a success value or an error, never both, without throwing for expected validation failures. Consumers SHALL be able to distinguish success and failure results through dedicated helpers.

#### Scenario: Success result

- **WHEN** an operation succeeds with a value
- **THEN** the returned result is marked successful and exposes that value

#### Scenario: Failure result

- **WHEN** an operation fails with an error
- **THEN** the returned result is marked as a failure and exposes that error

### Requirement: Domain errors expose stable identity

Domain errors SHALL extend the native `Error` type and SHALL expose a stable machine-readable `code`, a concrete `name`, and a human-readable `message`. Monetary validation errors SHALL use code `INVALID_MONEY`, and calendar period validation errors SHALL use code `INVALID_YEAR_MONTH`.

#### Scenario: Validation error identity

- **WHEN** a monetary or calendar period validation error is created
- **THEN** it is an `Error` instance with the concrete error name, its stable code, and its message

### Requirement: Monetary values represent safe integer cents

The shared kernel SHALL represent monetary values as immutable, currency-agnostic signed amounts stored as a safe integer number of cents. Creating a monetary value from a non-integer, non-finite, or unsafe integer input SHALL return a failure result instead of throwing.

#### Scenario: Valid monetary amounts

- **WHEN** a monetary value is created from zero, a positive safe integer, or a negative safe integer
- **THEN** creation succeeds and exposes the exact input value in cents

#### Scenario: Invalid monetary amounts

- **WHEN** a monetary value is created from a fractional number, `NaN`, `Infinity`, or an integer outside the safe integer range
- **THEN** creation returns a failure result carrying an `INVALID_MONEY` domain error

#### Scenario: Monetary sign and equality checks

- **WHEN** values are compared or inspected for sign
- **THEN** equality compares cents exactly and sign checks accurately report zero, negative, and non-negative amounts

### Requirement: Monetary arithmetic preserves exact cents

Monetary addition and subtraction SHALL compute exact integer-cent results without floating-point rounding. Arithmetic that would produce a value outside the safe integer range SHALL return a failure result instead of throwing.

#### Scenario: Addition and subtraction

- **WHEN** two monetary values are added or subtracted
- **THEN** the result equals the exact arithmetic sum or difference in cents and remains immutable

#### Scenario: Arithmetic overflow

- **WHEN** adding or subtracting produces a value outside the safe integer range
- **THEN** the operation returns a failure result carrying an `INVALID_MONEY` domain error

### Requirement: Calendar periods validate and format year-month pairs

The shared kernel SHALL represent calendar periods as immutable year-month pairs with a year from `1` to `9999` and a month from `1` to `12`. Periods SHALL format as `YYYY-MM` and SHALL be parseable from that format; invalid values SHALL return a failure result instead of throwing.

#### Scenario: Create a valid calendar period

- **WHEN** a calendar period is created with an integer year from `1` to `9999` and an integer month from `1` to `12`
- **THEN** creation succeeds and formatting returns the zero-padded `YYYY-MM` string

#### Scenario: Reject invalid calendar periods

- **WHEN** a calendar period is created with a non-integer year or month, a year outside `1..9999`, or a month outside `1..12`
- **THEN** creation returns a failure result carrying an `INVALID_YEAR_MONTH` domain error

#### Scenario: Parse a calendar period

- **WHEN** a valid `YYYY-MM` string is parsed
- **THEN** parsing returns the corresponding calendar period
- **AND WHEN** a malformed or out-of-range string is parsed
- **THEN** parsing returns a failure result carrying an `INVALID_YEAR_MONTH` domain error

### Requirement: Calendar periods compare and navigate chronologically

Calendar periods SHALL support chronological equality, before, and after comparisons. They SHALL provide previous and next period navigation with year rollover, returning a failure result when navigation would cross the supported year bounds.

#### Scenario: Compare calendar periods

- **WHEN** two calendar periods are compared
- **THEN** equality, before, and after results reflect chronological order by year and month

#### Scenario: Navigate across year boundaries

- **WHEN** moving to the previous period from January or to the next period from December
- **THEN** navigation succeeds with the adjacent year and the boundary month

#### Scenario: Prevent out-of-range navigation

- **WHEN** moving to the previous period from `0001-01` or to the next period from `9999-12`
- **THEN** navigation returns a failure result carrying an `INVALID_YEAR_MONTH` domain error
