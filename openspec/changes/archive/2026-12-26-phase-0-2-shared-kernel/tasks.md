# Tasks

## 1. Result and Domain Errors

- [x] 1.1 Add `src/shared/domain/result.ts` with `Result<T, E>`, `ok`, `err`, `isOk`, and `isErr`; verify `tests/unit/shared/domain/result.test.ts` passes and covers success/failure values and type guards
- [x] 1.2 Add `src/shared/domain/domain-error.error.ts`, `invalid-money.error.ts`, and `invalid-year-month.error.ts`; verify `tests/unit/shared/domain/domain-error.test.ts` passes and asserts `Error` inheritance, concrete `name`, stable `code`, and message

## 2. Money Value Object

- [x] 2.1 Implement `src/shared/domain/money.vo.ts` with `fromCents`, `equals`, `isNegative`, and `isZero`; verify `tests/unit/shared/domain/money.vo.test.ts` covers zero/positive/negative values, exact equality, sign checks, and rejects fractional, `NaN`, infinite, and unsafe-integer inputs with `InvalidMoneyError`
- [x] 2.2 Implement `Money.add` and `Money.subtract`; verify unit tests cover exact integer-cent arithmetic, negative operands, immutability, and safe-integer overflow returning an `INVALID_MONEY` failure

## 3. YearMonth Value Object

- [x] 3.1 Implement `src/shared/domain/year-month.vo.ts` with `create`, `parse`, and `toString`; verify `tests/unit/shared/domain/year-month.vo.test.ts` covers `YYYY-MM` formatting, valid boundaries, invalid year/month values, and malformed/out-of-range strings with `InvalidYearMonthError`
- [x] 3.2 Implement `equals`, `isBefore`, `isAfter`, `previous`, and `next` on `YearMonth`; verify unit tests cover chronological comparisons, year rollover in both directions, and boundary failures at `0001-01` and `9999-12`

## 4. Verification

- [x] 4.1 Inspect `src/shared/domain` for zero external imports, no barrel files, and one primary class/type per file, and confirm tests mirror the source layout under `tests/unit/shared/domain/`; verify `pnpm lint` passes
- [x] 4.2 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all commands exit 0 with the shared-kernel suite passing

## Workflow follow-up

- Archive the change after review and verification are satisfied.
- Mark the Phase 0.2 items complete in `docs/implementation-roadmap.md` once the change is archived.
