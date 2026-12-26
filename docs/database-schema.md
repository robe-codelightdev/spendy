# Database Schema Reference

Canonical location: `src/shared/infrastructure/db/schema.ts`.

- `currencies`: `id`, `code` (unique, e.g., `'UYU'`, `'USD'`), `symbol`, `name`, `decimal_digits`, `is_active`, `created_at`, `updated_at`.
- `profiles`: `id` (PK & FK -> `auth.users.id`), `email`, `full_name`, `avatar_url`, `theme` (`'dark' | 'light'`), `locale` (`'es' | 'en'`), `timezone` (default `'America/Montevideo'`), `base_currency_id` (FK -> `currencies.id`), `created_at`, `updated_at`.
- `categories`: `id`, `user_id`, `name`, `icon_key`, `color`, `default_budget_cents`, `sort_order`, + full audit (`created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_at`, `deleted_by`).
- `payment_methods`: `id`, `user_id`, `name`, `icon_key`, + full audit columns.
- `monthly_budgets`: `id`, `user_id`, `category_id`, `currency_id`, `year`, `month`, `allocated_amount_cents`, + full audit columns. Unique index on `(user_id, category_id, year, month)`.
- `expenses`: `id`, `user_id`, `category_id`, `payment_method_id`, `currency_id`, `amount_cents`, `exchange_rate`, `base_currency_id`, `base_amount_cents`, `description`, `expense_occurred_at` (UTC), `budget_year`, `budget_month`, + full audit columns.

## Related Documentation

- [Business rules & invariants](business-rules.md)
- [Architecture & folder structure](architecture.md)
- [PWA & security guardrails](pwa-security.md)
