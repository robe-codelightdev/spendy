# Spec Delta

## ADDED Requirements

### Requirement: Row Level Security isolates user-owned records by authenticated identity

The database SHALL enforce Row Level Security on `profiles`, `categories`, `payment_methods`, `monthly_budgets`, and `expenses` so each row is accessible only to the authenticated owner resolved from `auth.uid()`. No policy SHALL grant access to the `anon` role.

#### Scenario: Read only owned rows

- **WHEN** an authenticated user queries a user-owned table
- **THEN** only rows matching `auth.uid()` are returned

#### Scenario: Deny anonymous access

- **WHEN** a request runs as the `anon` role
- **THEN** `profiles`, `categories`, `payment_methods`, `monthly_budgets`, and `expenses` expose no rows and reject writes

#### Scenario: Reject cross-user inserts and updates

- **WHEN** an authenticated user attempts to insert or update a row owned by another user id
- **THEN** the database rejects the write

### Requirement: Profiles allow self-service select, insert, and update

Authenticated users SHALL be able to select, insert, and update only their own `profiles` row, where the row identifier equals `auth.uid()`. The update policy SHALL validate both the existing row and the resulting row.

#### Scenario: Create own profile

- **WHEN** an authenticated user inserts a profile whose `id` equals `auth.uid()`
- **THEN** the write succeeds

#### Scenario: Deny profile insertion for another user

- **WHEN** an authenticated user inserts a profile whose `id` differs from `auth.uid()`
- **THEN** the write is rejected

#### Scenario: Deny reassigning a profile

- **WHEN** an authenticated user updates their profile and changes `id` to another user id
- **THEN** the write is rejected

### Requirement: User-owned business records enforce owner on select, insert, and update

`categories`, `payment_methods`, `monthly_budgets`, and `expenses` SHALL allow authenticated users to select, insert, and update rows only when `user_id = auth.uid()`. Updates SHALL enforce `WITH CHECK` so rows cannot be reassigned to another user.

#### Scenario: List own business records

- **WHEN** an authenticated user queries categories, payment methods, monthly budgets, or expenses
- **THEN** only rows with `user_id = auth.uid()` are returned

#### Scenario: Create own business record

- **WHEN** an authenticated user inserts a category, payment method, monthly budget, or expense with `user_id = auth.uid()`
- **THEN** the write succeeds

#### Scenario: Deny reassigning a business record

- **WHEN** an authenticated user updates a business record so `user_id` no longer equals `auth.uid()`
- **THEN** the write is rejected

### Requirement: Client roles cannot hard-delete records

Row Level Security SHALL deny hard deletes from `authenticated` and `anon` on `currencies`, `profiles`, `categories`, `payment_methods`, `monthly_budgets`, and `expenses`. Business records SHALL be retired only through soft-delete updates.

#### Scenario: Deny hard delete by authenticated user

- **WHEN** an authenticated user attempts to delete one of their rows
- **THEN** the database deletes no rows and rejects the operation

#### Scenario: Allow soft delete by authenticated owner

- **WHEN** an authenticated user updates their own row with `deleted_at` and `deleted_by`
- **THEN** the soft delete succeeds while the row remains present

### Requirement: Currency catalog is readable by authenticated users and read-only to clients

`currencies` SHALL allow `authenticated` users to select all rows, including soft-deleted currencies, and SHALL expose no insert, update, or delete policies to `authenticated` or `anon`.

#### Scenario: Read active and soft-deleted currencies

- **WHEN** an authenticated user selects from `currencies`
- **THEN** both active and soft-deleted currency rows are visible

#### Scenario: Deny currency writes from client roles

- **WHEN** an `authenticated` or `anon` request tries to insert, update, or delete a currency
- **THEN** the database rejects the write

### Requirement: Seed migration provides MVP currencies idempotently

The database SHALL seed `UYU` (symbol `UY$`, name `Uruguayan Peso`, `decimal_digits = 2`) and `USD` (symbol `US$`, name `US Dollar`, `decimal_digits = 2`) in `currencies`. Both rows SHALL have null actor columns, null `deleted_at`, and audit timestamps, and applying the seed more than once SHALL leave existing rows unchanged.

#### Scenario: Apply seed to empty catalog

- **WHEN** the seed migration is applied to an empty `currencies` table
- **THEN** the `UYU` and `USD` rows exist with their configured symbols, names, decimal digits, null actors, and null `deleted_at`

#### Scenario: Reapply seed safely

- **WHEN** the seed migration is applied again or a currency already exists with code `UYU` or `USD`
- **THEN** no duplicate rows are created and existing rows are not modified
