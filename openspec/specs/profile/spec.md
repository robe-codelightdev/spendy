# profile Specification

## Purpose

Defines the user profile model, its validated preferences and immutable identity fields, and the core operations to read and update profile data with audit and observability safeguards.

## Requirements

### Requirement: Profile validates identity and profile field bounds

The profile domain SHALL represent id, email, fullName, avatarUrl, theme, locale, timezone, and baseCurrencyId, validating identifiers as UUIDs, email format with a maximum of 254 characters, fullName trimmed to a maximum of 120 characters with empty or whitespace values normalized to null, and avatarUrl normalized from empty to null, limited to 2048 characters, and parsed as an http(s) URL. Invalid values SHALL return typed domain errors.

#### Scenario: Valid profile with optional fields is accepted

- **WHEN** a profile is created with valid identifiers, email, supported preferences, a geographic timezone, and an optional full name or avatar
- **THEN** creation succeeds and preserves the normalized field values

#### Scenario: Full name bounds and normalization are enforced

- **WHEN** fullName is blank or whitespace
- **THEN** it is normalized to null
- **WHEN** fullName exceeds 120 characters after trimming
- **THEN** creation returns a typed validation error

#### Scenario: Invalid identity and contact fields are rejected

- **WHEN** id or baseCurrencyId is not a valid UUID, email is invalid or longer than 254 characters, or avatarUrl is longer than 2048 characters or not an http(s) URL
- **THEN** creation returns a typed validation error

### Requirement: Profile preferences allow only supported theme and locale values

The profile domain SHALL accept only `light` or `dark` for `theme` and only `es` or `en` for `locale`, returning typed domain errors for any other value.

#### Scenario: Supported preferences are accepted

- **WHEN** a profile uses theme `light` or `dark` and locale `es` or `en`
- **THEN** validation succeeds

#### Scenario: Unsupported preferences are rejected

- **WHEN** theme is not `light` or `dark`, or locale is not `es` or `en`
- **THEN** validation returns a typed domain error

### Requirement: Profile timezone accepts only geographic IANA zones

The profile domain SHALL require a non-empty, trimmed IANA timezone with a maximum of 64 characters, accepting recognized geographic zones such as `America/Montevideo` and `Europe/London` and rejecting `UTC`, `Etc/*`, `GMT`, fixed-offset values, unknown zones, and malformed values with a typed domain error.

#### Scenario: Geographic IANA timezone is accepted

- **WHEN** a profile is created or updated with `America/Montevideo`, `Europe/London`, or another recognized geographic IANA zone
- **THEN** validation succeeds and preserves the timezone

#### Scenario: UTC and fixed-offset zones are rejected

- **WHEN** a profile timezone is `UTC`, an `Etc/*` value, `GMT`, or a fixed-offset value
- **THEN** validation returns a typed domain error

#### Scenario: Invalid or overlong timezone is rejected

- **WHEN** a profile timezone is empty, unknown to the runtime, or longer than 64 characters
- **THEN** validation returns a typed domain error

### Requirement: Profile updates change only editable fields

A profile update SHALL allow changes only to fullName, theme, locale, and timezone, SHALL preserve id, email, baseCurrencyId, and avatarUrl, and SHALL reject any attempt to change an immutable or read-only field with a typed error without modifying the original profile.

#### Scenario: Editable fields update successfully

- **WHEN** a profile update changes full name, theme, locale, or timezone with valid values
- **THEN** a new profile state is returned with the changes applied and immutable fields unchanged

#### Scenario: Base currency mutation is rejected

- **WHEN** a profile update attempts to change baseCurrencyId
- **THEN** the update returns a typed immutable-field error and leaves the profile unchanged

#### Scenario: Identity, email, and avatar mutations are rejected

- **WHEN** a profile update attempts to change id, email, or avatarUrl
- **THEN** the update returns a typed immutable-field error and leaves the profile unchanged

### Requirement: Profile operations are scoped to the supplied user identifier and ignore soft-deleted profiles

Profile read and update operations SHALL accept a server-verified user identifier, return data only for the matching profile whose `deleted_at` is null, and return a typed not-found error when no active profile exists.

#### Scenario: Active profile is returned for its user

- **WHEN** a profile read or update targets an active profile with the matching user identifier
- **THEN** the operation succeeds for that profile only

#### Scenario: Missing profile is not found

- **WHEN** a profile read or update targets a user identifier with no profile row
- **THEN** the operation returns a typed not-found error

#### Scenario: Soft-deleted profile is treated as not found

- **WHEN** the matching profile has `deleted_at` set
- **THEN** reads return not found and updates do not modify the row

### Requirement: Profile updates persist audit metadata

A successful profile update SHALL persist the editable fields, set `updated_at` to the current database timestamp and `updated_by` to the acting user identifier, preserve creation audit fields and immutable columns, and return the persisted profile.

#### Scenario: Update writes audit columns

- **WHEN** a valid profile update is persisted
- **THEN** updated_at and updated_by reflect the update while created_at, created_by, and immutable fields remain unchanged

#### Scenario: Update returns the persisted profile

- **WHEN** persistence succeeds
- **THEN** the use case returns a successful result containing the updated profile values

### Requirement: Profile failures use typed results and detailed observability

Profile domain, use-case, and repository outcomes SHALL use the shared typed result contract instead of throwing for expected failures. Failures SHALL be recorded through observability with feature, operation, acting user identifier, and error code, name, and message; persistence failures SHALL record sanitized technical details only in observability, and logs SHALL NOT include email, full name, avatar URL, or timezone values.

#### Scenario: Validation and not-found failures return typed results

- **WHEN** profile validation fails or an active profile is not found
- **THEN** the use case returns a failed result with the corresponding typed error instead of throwing

#### Scenario: Repository persistence failure is caught and logged

- **WHEN** the database operation throws unexpectedly during a profile read or update
- **THEN** the repository returns a failed result with a generic persistence error and records sanitized failure details with the user identifier through observability

#### Scenario: Raw profile field values are not logged

- **WHEN** a profile validation, not-found, or persistence failure is recorded
- **THEN** the observability entry includes the user identifier and error metadata but not email, full name, avatar URL, or timezone values

### Requirement: Profile infrastructure exposes a wired container

Profile infrastructure SHALL provide a composition container that wires a Drizzle-backed profile repository and the profile read and update use cases with the shared database client and observability.

#### Scenario: Container exposes profile use cases

- **WHEN** the profile container is created
- **THEN** it provides the profile read and update use cases wired over a single profile repository and shared observability

#### Scenario: Container does not resolve authentication sessions

- **WHEN** profile use cases are invoked through the container
- **THEN** they operate on the user identifier supplied in their input without reading cookies or resolving an auth session
