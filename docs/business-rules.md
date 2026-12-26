# Core Business Rules (Invariants)

1. **Monthly Budgets (`Year + Month + Category`):**
   - Budgets are scoped per user, calendar year, month (`1..12`), and category.
   - **Lazy Initialization:** When accessing a `(year, month)` period that has no rows in `monthly_budgets` yet, the backend automatically initializes the month inside a database transaction by copying the allocated amounts from the most recent prior period (or falling back to `categories.default_budget_cents` for active categories where `deleted_at IS NULL`).
2. **Historical Immutability:**
   - Users can edit `allocated_amount_cents` for the **current** `(year, month)` (evaluated in the user's `profile.timezone`).
   - Past closed months (`year < currentYear || (year === currentYear && month < currentMonth)`) are strictly **read-only** for budget allocations. Any mutation attempt must be rejected by the domain/use-case with `ClosedBudgetPeriodError`.
3. **Expense Imputation by Occurrence Date (Timezone-Aware):**
   - Every expense has an editable `expense_occurred_at` timestamp (stored in UTC).
   - Because users often log weekend expenses that occurred on a Thursday belonging to the previous month, the backend converts `expense_occurred_at` to the user's `profile.timezone` (e.g., `America/Montevideo`) to derive `budget_year` and `budget_month`.
   - Expenses **always** deduct from the budget of `(budget_year, budget_month)` derived from `expense_occurred_at`, never from `created_at`.
4. **Overdrafts Allowed:**
   - Saving or editing an expense is **always allowed**, even if total spending exceeds `allocated_amount_cents` (resulting in a negative remaining balance). Never add `CHECK (remaining >= 0)` constraints.
5. **Multi-Currency with Immutable Base Snapshot:**
   - All monetary amounts are stored as integer/bigint **cents** (`_cents`) to eliminate floating-point errors.
   - Global `currencies` catalog is system-managed. The MVP seed provides `UYU` (`UY$`, Uruguayan Peso) and `USD` (`US$`, US Dollar); additional currencies can be added through migrations. A currency is active while `deleted_at IS NULL`; disabling a currency is a soft delete. Users have an immutable `base_currency_id` (default `UYU`) set on profile creation.
   - Every expense stores:
     - `amount_cents` + `currency_id` (original receipt amount/currency).
     - `exchange_rate` (`numeric(12, 6)`, defaults to `'1.000000'` when `currency_id === base_currency_id`, or fetched via `ExchangeRateProvider` with manual user override).
     - `base_amount_cents` + `base_currency_id` (pre-calculated snapshot in user's base currency at write time: `Math.round(amountCents * exchangeRate)`).
   - Monthly budget totals and remaining balances are always aggregated using `SUM(base_amount_cents)`.
6. **Soft-Delete & Full Auditability:**
   - All six tables (`currencies`, `profiles`, `categories`, `payment_methods`, `monthly_budgets`, `expenses`) store full audit metadata (`created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`, `deleted_by`).
   - User-owned tables require `created_by` and `updated_by` references to `auth.users.id`; system-seeded `currencies` may have null actors. `deleted_at` and `deleted_by` are nullable.
   - Business records (`categories`, `payment_methods`, `monthly_budgets`, `expenses`) never execute hard `DELETE` statements; they use soft-delete (`deleted_at`, `deleted_by`) and referenced rows are never hard-deleted or cascaded.
   - All user-scoped tables enforce Row Level Security (RLS) in Supabase: `authenticated` users can `SELECT`, `INSERT`, and `UPDATE` only their own `profiles` row (`auth.uid() = id`) and business rows (`auth.uid() = user_id`), with updates also checked on the resulting row. `anon` has no access and client roles cannot hard-delete. `currencies` are readable by `authenticated` users (including soft-deleted rows) and writable only through migrations or service roles.

## Related Documentation

- [Architecture & folder structure](architecture.md)
- [Database schema](database-schema.md)
- [Coding conventions](coding-conventions.md)
