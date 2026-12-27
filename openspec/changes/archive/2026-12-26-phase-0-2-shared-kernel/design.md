# Design

## Context

See `proposal.md` for motivation and `specs/shared-kernel/spec.md` for behavior requirements. The shared domain files will live under `src/shared/domain/` and must have zero external imports. Unit tests live under `tests/unit/shared/domain/`, mirroring the source path, and run with the Node Vitest configuration and `@` alias established in `phase-0-1-tooling-baseline`.

## Goals / Non-Goals

**Goals:**

- Provide explicit, `Result`-based validation with no throwing for expected domain validation failures.
- Follow the naming and file conventions from `docs/coding-conventions.md`: kebab-case role suffixes, one primary class/type per file, explicit imports, and no barrel files.
- Cover all specified scenarios and boundary cases with focused unit tests.

**Non-Goals:**

- Currency associations, exchange-rate conversion, or locale-aware formatting in `Money`.
- Timezone-aware conversion from instants or occurred dates into a budget period.
- Generic `Result` combinators beyond the helpers required by the specs.
- Any UI, server action, database, or observability integration.

## Decisions

- **Result representation**: `result.ts` exports `Result<T, E>` as a readonly discriminated union using `{ ok: true; value: T }` and `{ ok: false; error: E }`, plus `ok`, `err`, `isOk`, and `isErr` helpers. A class-based wrapper was rejected because the plain union narrows naturally in TypeScript and is trivially serializable across layers.
- **Domain error base**: `domain-error.error.ts` exports abstract `DomainError extends Error` with an abstract readonly `code: string` and a constructor that sets `this.name = new.target.name`. Concrete errors live in their own files: `invalid-money.error.ts` (`InvalidMoneyError`, code `INVALID_MONEY`) and `invalid-year-month.error.ts` (`InvalidYearMonthError`, code `INVALID_YEAR_MONTH`).
- **Money**: `money.vo.ts` exports `Money` with a private constructor and a readonly `cents` integer. `fromCents` validates with `Number.isSafeInteger` and returns `Result<Money, InvalidMoneyError>`, normalizing `-0` to `0`. `add` and `subtract` delegate to `fromCents` so safe-integer overflow returns a failure instead of throwing. It also exposes `equals`, `isNegative`, and `isZero`. It stays currency-agnostic per the agreed decision; callers/entities retain currency identifiers and must only combine amounts in the same currency. `bigint` was rejected because it is not JSON/React-serializable and conversion formulas already operate on numbers.
- **YearMonth**: `year-month.vo.ts` exports `YearMonth` with a private constructor storing readonly `year` and `month`. `create(year, month)` validates integer year `1..9999` and integer month `1..12`. `parse(raw)` requires the `YYYY-MM` shape and delegates validation to `create`. Comparisons use chronological year/month ordering; `previous` and `next` handle month and year rollover and return `Result` failures at the year bounds `0001-01` and `9999-12`. `toString` zero-pads to `YYYY-MM`. Timezone-to-period derivation is intentionally deferred to the feature that needs it.
- **Imports and layout**: domain files use relative imports only between sibling files and no external imports. Tests import through `@/shared/domain/...` from mirrored files: `result.test.ts`, `domain-error.test.ts`, `money.vo.test.ts`, and `year-month.vo.test.ts`.

## Risks / Trade-offs

- [Currency-agnostic Money allows mixing amounts from different currencies] -> Currency ownership stays in entities and use cases, which only aggregate base-currency cents; document the convention in `Money` and enforce it in later feature logic.
- [`Result`-returning factories add verbosity in consumers] -> Keep the public API minimal and add composition helpers only when a real need appears.
- [Money overflow or YearMonth bound navigation could surface in unexpected places] -> Both are explicit failure results and covered by boundary tests.
- [Extending `Error` can lose the prototype chain under some compiler targets] -> Project targets ES2017 native classes; tests assert `instanceof` and concrete `name`/`code`.

## Migration Plan

Additive source and test files only. No database, deployment, or configuration migration. Rollback removes `src/shared/domain/` and `tests/unit/shared/domain/`.

## Open Questions

None.
