# database-schema Specification

## Purpose

Defines the relational persistence model, audit metadata, and database-enforced invariants for Spendy's global catalogs, user profiles, monthly budgets, and expenses.

## Requirements

### Requirement: Public schema stores business tables and references Auth users externally

The database SHALL store `currencies`, `profiles`, `categories`, `payment_methods`, `monthly_budgets`, and `expenses` in the `public` schema. User identity SHALL remain owned by Supabase Auth: `profiles.id` and user-scoped foreign keys SHALL reference `auth.users.id` without creating or modifying objects in the `auth` schema.

#### Scenario: Fresh migration creates public tables

- **WHEN** the initial migration is applied to a database with `auth.users` present and an empty `public` schema
- **THEN** all six tables exist in `public` and the `auth` schema is unchanged

#### Scenario: Reject unknown user reference

- **WHEN** a profile or user-owned row is inserted with an auth user id that does not exist
- **THEN** the database rejects the write with a foreign key violation

### Requirement: Currency catalog uses soft-delete audit instead of an active flag

The `currencies` table SHALL store a unique currency code, symbol, name, decimal digits between 0 and 6, and full audit columns. It SHALL NOT have an `is_active` flag; a currency SHALL be considered active when `deleted_at` is null and inactive when `deleted_at` is set. Actor columns MAY be null for system-seeded rows.

#### Scenario: Reject duplicate currency code

- **WHEN** a second currency is inserted with an existing code
- **THEN** the database rejects the write with a unique constraint violation

#### Scenario: Derive active state from soft delete

- **WHEN** a currency row has `deleted_at` null it is active, and when `deleted_at` is set it is inactive
- **THEN** no separate active flag column exists on the table

#### Scenario: Reject invalid decimal digits

- **WHEN** `decimal_digits` is outside the range 0 to 6
- **THEN** the database rejects the write

#### Scenario: Accept seed rows without an actor

- **WHEN** a currency is inserted with `created_by` and `updated_by` set to null
- **THEN** the database accepts the row

### Requirement: Profiles persist user preferences with validated enums and defaults

Each `profiles` row SHALL use the same UUID as its `auth.users` row and store a required email, optional full name and avatar URL, theme (`light` or `dark`, default `light`), locale (`es` or `en`, default `es`), timezone (default `America/Montevideo`), a required base currency reference, and full audit metadata with required actor columns.

#### Scenario: Apply profile defaults

- **WHEN** a profile is inserted with only id, email, base currency, and required audit fields
- **THEN** theme is `light`, locale is `es`, timezone is `America/Montevideo`, and full name and avatar URL are null

#### Scenario: Reject unsupported theme or locale

- **WHEN** a profile is inserted with a theme other than `light`/`dark` or a locale other than `es`/`en`
- **THEN** the database rejects the write

#### Scenario: Reject missing base currency

- **WHEN** a profile references a `base_currency_id` that does not exist
- **THEN** the database rejects the write with a foreign key violation

### Requirement: User-owned records carry full audit metadata and support soft delete

The `categories`, `payment_methods`, `monthly_budgets`, and `expenses` tables SHALL store required `created_by` and `updated_by` actor references to `auth.users.id`, creation and update timestamps, and nullable `deleted_at` and `deleted_by` soft-delete columns. Referenced parent rows SHALL NOT be hard-deleted or cascaded while referenced.

#### Scenario: Reject missing actor on user-owned records

- **WHEN** a category, payment method, monthly budget, or expense is inserted without `created_by` or `updated_by`
- **THEN** the database rejects the write

#### Scenario: Soft delete retains references

- **WHEN** a record is soft-deleted by setting `deleted_at` and `deleted_by`
- **THEN** the row remains present and its foreign keys remain valid

#### Scenario: Reject hard delete of referenced rows

- **WHEN** a currency, category, payment method, user, or auth user is hard-deleted while referenced
- **THEN** the database rejects the delete instead of cascading

### Requirement: Monetary columns use integer cents and positive exchange rates

The schema SHALL store monetary values in integer-cent `bigint` columns and exchange rates in `numeric(12, 6)`. Expense amounts and exchange rates SHALL be positive, budget and default allocations SHALL be non-negative, and base amount snapshots SHALL be non-negative; the schema SHALL NOT require a non-negative remaining balance.

#### Scenario: Reject non-positive expense amount or exchange rate

- **WHEN** an expense has `amount_cents` less than or equal to zero or `exchange_rate` less than or equal to zero
- **THEN** the database rejects the write

#### Scenario: Reject negative allocations

- **WHEN** a category `default_budget_cents` or monthly budget `allocated_amount_cents` is negative
- **THEN** the database rejects the write

#### Scenario: Allow expense totals to exceed allocations

- **WHEN** saved expenses exceed the allocated budget for a category and period
- **THEN** the expenses are accepted because no remaining-balance check exists

### Requirement: Budget and expense periods enforce valid calendar values and budget uniqueness

The `monthly_budgets` and `expenses` tables SHALL enforce month values from 1 to 12 and years from 1 to 9999. `monthly_budgets` SHALL enforce a unique combination of user, category, year, and month.

#### Scenario: Reject invalid month

- **WHEN** `month` or `budget_month` is outside the range 1 to 12
- **THEN** the database rejects the write

#### Scenario: Reject invalid year

- **WHEN** `year` or `budget_year` is outside the range 1 to 9999
- **THEN** the database rejects the write

#### Scenario: Reject duplicate budget period

- **WHEN** a second monthly budget is inserted for the same user, category, year, and month
- **THEN** the database rejects the write with a unique constraint violation

### Requirement: Initial migration applies without modifying the Auth schema

The initial SQL migration SHALL create all public tables, enums, constraints, and indexes from the canonical schema and SHALL apply successfully against a Supabase database where `auth.users` exists. The generated migration SHALL NOT contain DDL that creates, alters, or drops objects in the `auth` schema.

#### Scenario: Apply initial migration

- **WHEN** the initial migration is applied to a clean `public` schema with `auth.users` present
- **THEN** it completes and creates all six tables and both enums

#### Scenario: Leave Auth schema untouched

- **WHEN** the generated migration SQL is inspected
- **THEN** no `CREATE`, `ALTER`, or `DROP` statement targets the `auth` schema
