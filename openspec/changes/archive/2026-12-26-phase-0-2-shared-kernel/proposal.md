# Proposal

## Why

Feature slices need a small, dependency-free domain foundation for explicit error handling, exact monetary amounts in integer cents, and validated calendar periods. Building these primitives now avoids duplicated validation and ad-hoc error handling across budgets, expenses, and UI layers.

## What Changes

- Add `Result<T, E>` with `ok`, `err`, `isOk`, and `isErr` helpers as a discriminated union.
- Add an abstract `DomainError` base class extending `Error` with a machine-readable `code` and concrete `name`.
- Add `InvalidMoneyError` and `InvalidYearMonthError` domain errors.
- Add the `Money` value object representing signed integer cents as a safe JavaScript number, with `Result`-returning `fromCents`, `add`, and `subtract` factories, plus equality and sign checks.
- Add the `YearMonth` value object with `Result`-returning `create` and `parse`, comparison methods, `previous`/`next` navigation with year rollover, and `toString` formatting as `YYYY-MM`.
- Add mirrored Vitest unit tests covering valid cases, validation failures, boundary values, arithmetic, comparison, and period navigation.
- Keep `src/shared/domain` free of external imports and add no runtime dependencies.

## Capabilities

### New Capabilities

- `shared-kernel`: foundational domain primitives for explicit results, typed domain errors, exact integer-cent monetary values, and validated calendar periods.

### Modified Capabilities

None.

## Impact

- Affected code: new files under `src/shared/domain/` and mirrored tests under `tests/unit/shared/domain/`.
- No database schema, API, dependency, or UI changes.
- `pnpm test:unit` gains its first real test suite.
