# Database Schema Reference

Canonical location: `src/shared/infrastructure/db/schema.ts`.

All six tables live in the `public` schema and carry full audit columns:

- `created_at`, `updated_at`: `timestamptz` `NOT NULL`, default `now()`.
- `created_by`, `updated_by`: `uuid` foreign keys to `auth.users.id`. Required on `profiles` and user-owned business tables; nullable on `currencies` for system-seeded rows.
- `deleted_at` (`timestamptz`), `deleted_by` (`uuid` FK to `auth.users.id`): nullable on all tables.

`auth.users` is owned by Supabase Auth. Spendy migrations reference it only through foreign keys and never create or modify objects in the `auth` schema. Foreign keys use `NO ACTION` (no cascades).

Enums:

- `profile_theme`: `'light' | 'dark'` (default `'light'`).
- `profile_locale`: `'es' | 'en'` (default `'es'`).

Tables:

- `currencies`: `id`, `code` (unique, e.g., `'UYU'`, `'USD'`), `symbol`, `name`, `decimal_digits` (default `2`, check `0..6`), + full audit columns with nullable actors. Active when `deleted_at IS NULL`; there is no `is_active` column.
- `profiles`: `id` (PK & FK -> `auth.users.id`, no default), `email`, `full_name` (nullable), `avatar_url` (nullable), `theme` (`profile_theme`, default `'light'`), `locale` (`profile_locale`, default `'es'`), `timezone` (default `'America/Montevideo'`), `base_currency_id` (FK -> `currencies.id`), + full audit columns with required actors.
- `categories`: `id`, `user_id` (FK -> `auth.users.id`), `name`, `icon_key`, `color`, `default_budget_cents` (default `0`, check `>= 0`), `sort_order` (default `0`), + full audit columns. Index on `user_id`.
- `payment_methods`: `id`, `user_id` (FK -> `auth.users.id`), `name`, `icon_key`, + full audit columns. Index on `user_id`.
- `monthly_budgets`: `id`, `user_id` (FK -> `auth.users.id`), `category_id` (FK -> `categories.id`), `currency_id` (FK -> `currencies.id`), `year` (check `1..9999`), `month` (check `1..12`), `allocated_amount_cents` (check `>= 0`), + full audit columns. Unique index on `(user_id, category_id, year, month)` and index on `(user_id, year, month)`.
- `expenses`: `id`, `user_id` (FK -> `auth.users.id`), `category_id` (FK -> `categories.id`), `payment_method_id` (FK -> `payment_methods.id`), `currency_id` (FK -> `currencies.id`), `amount_cents` (check `> 0`), `exchange_rate` (`numeric(12, 6)`, check `> 0`), `base_currency_id` (FK -> `currencies.id`), `base_amount_cents` (check `>= 0`), `description` (nullable), `expense_occurred_at` (`timestamptz`), `budget_year` (check `1..9999`), `budget_month` (check `1..12`), + full audit columns. Indexes on `(user_id, budget_year, budget_month)` and `(user_id, expense_occurred_at)`. No remaining-balance check, so overdrafts are allowed.

## Seeded Currencies

The seed migration inserts the following rows idempotently (`ON CONFLICT (code) DO NOTHING`), with null `created_by`/`updated_by`, null `deleted_at`, and default audit timestamps:

| code | symbol | name | decimal_digits |
| --- | --- | --- | --- |
| `UYU` | `UY$` | Uruguayan Peso | 2 |
| `USD` | `US$` | US Dollar | 2 |

Additional currencies are added through new migrations.

## Row Level Security

All six tables have Row Level Security enabled and policies declared in `schema.ts`:

| Table | `authenticated` | `anon` | `service_role` / `postgres` |
| --- | --- | --- | --- |
| `currencies` | `SELECT` all rows (including soft-deleted); no writes | No access | Bypass RLS |
| `profiles` | `SELECT`, `INSERT`, `UPDATE` where `id = auth.uid()` | No access | Bypass RLS |
| `categories`, `payment_methods`, `monthly_budgets`, `expenses` | `SELECT`, `INSERT`, `UPDATE` where `user_id = auth.uid()`; updates also enforce `WITH CHECK` on `user_id` | No access | Bypass RLS |

No client role has a `DELETE` policy; hard deletes are denied and records are retired via soft-delete `UPDATE`. RLS enforces row ownership only; column-level and period invariants remain in domain/use cases.

## Related Documentation

- [Business rules & invariants](business-rules.md)
- [Architecture & folder structure](architecture.md)
- [PWA & security guardrails](pwa-security.md)
