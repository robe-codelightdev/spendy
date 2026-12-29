# Spec Delta

## ADDED Requirements

### Requirement: Drizzle profile provisioner creates initial profiles idempotently

The initial profile provisioner SHALL ensure profiles through the Drizzle database client: when a profile already exists, return success without modifying it; otherwise resolve the active `UYU` currency and insert the profile with default settings and audit actors, using conflict-safe insertion for repeated runs.

#### Scenario: Existing profile is preserved

- **WHEN** provisioning runs for a user who already has a profile
- **THEN** provisioning reports success without modifying the existing profile

#### Scenario: New profile receives default settings

- **WHEN** provisioning runs for a user without a profile and an active `UYU` currency exists
- **THEN** a profile is inserted with the user's id and email, theme `light`, locale `es`, timezone `America/Montevideo`, null full name and avatar, `UYU` as base currency, and `created_by` and `updated_by` set to the user id

#### Scenario: Repeated or concurrent provisioning is conflict-safe

- **WHEN** provisioning attempts to insert a profile while another provisioning for the same user has already created it
- **THEN** the conflict is ignored and provisioning reports success without overwriting the existing profile

#### Scenario: Unexpected database failure returns a typed error

- **WHEN** a database operation during provisioning fails unexpectedly
- **THEN** provisioning returns a failed result containing a `ProfileProvisioningError` instead of throwing

### Requirement: Missing active base currency is a distinct provisioning failure

The auth domain SHALL provide a `BaseCurrencyUnavailableError` with stable code `BASE_CURRENCY_UNAVAILABLE` that extends `ProfileProvisioningError`, and initial profile provisioning SHALL return it when creating a new profile requires an active `UYU` currency and none exists, preserving provisioning error identity for existing use cases.

#### Scenario: Missing active UYU returns base-currency error

- **WHEN** provisioning runs for a user without a profile and no active `UYU` currency exists
- **THEN** provisioning returns a failed result containing a `BaseCurrencyUnavailableError` whose code is `BASE_CURRENCY_UNAVAILABLE`

#### Scenario: Soft-deleted UYU is unavailable

- **WHEN** the only `UYU` currency row is soft-deleted and provisioning creates a new profile
- **THEN** provisioning returns the base-currency error without inserting a profile

#### Scenario: Existing profile is unaffected by unavailable currency

- **WHEN** a user already has a profile and no active `UYU` currency exists
- **THEN** provisioning reports success without modifying the profile

## MODIFIED Requirements

### Requirement: Auth container is request-scoped

The auth infrastructure SHALL provide an asynchronous per-request container factory that creates a fresh Supabase server client for each request and wires authenticated-user lookup, logout, password reset request, password update, password sign-in, and auth callback completion use cases over a single auth gateway instance and a Drizzle-backed profile provisioner.

#### Scenario: Separate containers do not share a Supabase client

- **WHEN** the container factory is called for separate requests
- **THEN** each container creates its own Supabase server client and no client state is shared between requests

#### Scenario: Gateway-only auth use cases are wired

- **WHEN** a container is created
- **THEN** authenticated-user lookup, logout, password reset request, and password update use cases are available and share the container's auth gateway

#### Scenario: Sign-in and callback use cases are wired with profile provisioning

- **WHEN** a container is created
- **THEN** password sign-in and auth callback completion use cases are available and provision initial profiles through the container's Drizzle-backed profile provisioner
