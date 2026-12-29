# auth Specification

## Purpose

Provides the infrastructure-agnostic authentication core: validated user identity, ports for authentication and initial profile provisioning, and application use cases for login, password recovery, logout, auth callback completion, and authenticated-user verification.

## Requirements

### Requirement: Validated authenticated user identity

The auth domain SHALL represent an authenticated user with a non-empty identifier and a valid non-empty email address, rejecting invalid identity values with a typed domain error.

#### Scenario: Valid user identity is created
- **WHEN** an identifier and a valid email address are provided
- **THEN** a validated authenticated user value is returned

#### Scenario: Invalid user identity is rejected
- **WHEN** the identifier is empty or the email address is invalid
- **THEN** an invalid auth user error is returned without throwing

### Requirement: Password sign-in with initial profile provisioning

The login use case SHALL authenticate the user by email and password through the auth gateway and, only after successful authentication, SHALL ensure the user's initial profile exists through the profile provisioner.

#### Scenario: Successful sign-in provisions the profile
- **WHEN** the user submits valid credentials
- **THEN** the auth gateway signs the user in and the profile provisioner ensures an initial profile for the authenticated user

#### Scenario: Authentication failure does not provision a profile
- **WHEN** the auth gateway rejects the credentials
- **THEN** login returns the authentication failure and the profile provisioner is not invoked

#### Scenario: Profile provisioning failure fails login
- **WHEN** authentication succeeds but initial profile provisioning fails
- **THEN** login returns the provisioning failure instead of reporting success

### Requirement: Password recovery request

The password recovery use case SHALL request a password reset email for the supplied email address and redirect target through the auth gateway and SHALL return the gateway outcome.

#### Scenario: Recovery email request succeeds
- **WHEN** the user submits an email address and redirect target
- **THEN** the auth gateway is asked to send the password recovery email with that address and redirect target and the use case returns success

#### Scenario: Recovery email request fails
- **WHEN** the auth gateway fails to process the recovery request
- **THEN** the use case returns the typed auth failure

### Requirement: Password update from recovery session

The password update use case SHALL set a new password for the current authenticated recovery session through the auth gateway and SHALL return the gateway outcome.

#### Scenario: Password update succeeds
- **WHEN** the user submits a new password during an authenticated recovery session
- **THEN** the auth gateway updates the user's password and the use case returns success

#### Scenario: Password update fails
- **WHEN** the auth gateway fails to update the password
- **THEN** the use case returns the typed auth failure

### Requirement: Logout

The logout use case SHALL end the current authentication session through the auth gateway and return the gateway outcome.

#### Scenario: Successful logout
- **WHEN** logout is requested for an authenticated session
- **THEN** the auth gateway signs the user out and the use case returns success

#### Scenario: Logout failure
- **WHEN** the auth gateway fails to sign the user out
- **THEN** the use case returns the typed auth failure

### Requirement: Auth callback completion with initial profile provisioning

The auth callback use case SHALL exchange a supplied authorization code for an authenticated user through the auth gateway and, only after successful exchange, SHALL ensure the user's initial profile exists through the profile provisioner.

#### Scenario: Callback completes and provisions the profile
- **WHEN** the auth gateway successfully exchanges a valid authorization code
- **THEN** the callback use case ensures an initial profile for the authenticated user and returns success with the user

#### Scenario: Callback exchange failure stops profile provisioning
- **WHEN** the auth gateway reports that the authorization code is invalid or expired
- **THEN** the callback use case returns the auth failure and the profile provisioner is not invoked

### Requirement: Server-verified authenticated user lookup

The authenticated-user use case SHALL obtain the current user through a server-verified gateway lookup, returning the validated user when present, `null` when no session exists, and a typed failure when the lookup fails.

#### Scenario: Authenticated user is found
- **WHEN** the auth gateway returns a valid current user
- **THEN** the use case returns the validated authenticated user

#### Scenario: No active session
- **WHEN** the auth gateway reports no current user
- **THEN** the use case returns a successful `null` result

#### Scenario: User lookup fails
- **WHEN** the auth gateway fails to verify the current user
- **THEN** the use case returns the typed auth failure

### Requirement: Initial profile provisioning contract

The profile provisioning port SHALL ensure an initial profile exists for a newly signed-in user without overwriting an existing profile when the operation is repeated.

#### Scenario: First sign-in creates the profile
- **WHEN** provisioning runs for a user without a profile
- **THEN** the provisioner creates the user's initial profile with the default profile settings

#### Scenario: Repeated provisioning is idempotent
- **WHEN** provisioning runs again for a user who already has a profile
- **THEN** the existing profile is preserved and provisioning reports success

### Requirement: Expected auth failures use typed results

Expected authentication, gateway, and profile provisioning failures SHALL be returned as typed error values through the shared result contract rather than thrown exceptions.

#### Scenario: Gateway failure is returned as a typed error
- **WHEN** any auth use case receives a failed gateway outcome
- **THEN** the use case returns a failed result containing the corresponding typed error

#### Scenario: Domain validation failure is returned as a typed error
- **WHEN** the auth gateway or domain produces an invalid authenticated user identity
- **THEN** the failure is returned as an invalid auth user error through the result contract

### Requirement: Supabase auth gateway performs auth operations

The Supabase auth gateway SHALL execute password sign-in, password recovery email request, password update, sign-out, authorization code exchange, and server-verified current-user lookup through the request-scoped Supabase server client and SHALL return every outcome through the shared result contract.

#### Scenario: Password sign-in succeeds

- **WHEN** Supabase authenticates the supplied email and password
- **THEN** the gateway returns the authenticated user's identifier and email through a successful result

#### Scenario: Authorization code exchange succeeds

- **WHEN** Supabase exchanges a valid authorization code for a session
- **THEN** the gateway returns the authenticated user's identifier and email through a successful result

#### Scenario: Password recovery email request succeeds

- **WHEN** the user requests password recovery for an email and redirect target
- **THEN** the gateway asks Supabase to send the recovery email with that email and redirect target and returns a successful result

#### Scenario: Password update succeeds

- **WHEN** the current recovery session updates its password
- **THEN** the gateway updates the password through Supabase and returns a successful result

#### Scenario: Sign-out succeeds

- **WHEN** sign-out is requested for the current session
- **THEN** the gateway signs out through Supabase and returns a successful result

#### Scenario: Current user is found

- **WHEN** Supabase verifies an active session and returns its user
- **THEN** the gateway returns the authenticated user's identifier and email through a successful result

#### Scenario: Current user lookup has no active session

- **WHEN** Supabase reports that the current session is missing or its refresh token is rejected
- **THEN** the gateway returns a successful result with no user

#### Scenario: Provider user has no email

- **WHEN** Supabase returns an authenticated user without an email address
- **THEN** the gateway returns the user identifier with an empty email string so domain validation rejects the identity

### Requirement: Authentication rejections map to authentication failures

The gateway SHALL map rejected credentials, unconfirmed email sign-in attempts, banned accounts, invalid or expired authorization codes, and password updates attempted without an active session (including rejected session refresh) to an authentication failure error rather than a gateway error.

#### Scenario: Invalid credentials are rejected

- **WHEN** Supabase rejects the supplied email and password
- **THEN** the gateway returns an authentication failure error

#### Scenario: Unconfirmed email sign-in is rejected

- **WHEN** Supabase rejects sign-in because the account email is not confirmed
- **THEN** the gateway returns an authentication failure error

#### Scenario: Banned account sign-in is rejected

- **WHEN** Supabase rejects sign-in because the account is banned
- **THEN** the gateway returns an authentication failure error

#### Scenario: Invalid or expired authorization code is rejected

- **WHEN** Supabase rejects the authorization code as invalid or expired
- **THEN** the gateway returns an authentication failure error

#### Scenario: Password update has no authenticated session

- **WHEN** a password update is attempted without an active session or with a rejected session refresh token
- **THEN** the gateway returns an authentication failure error

### Requirement: Weak and reused password failures are distinguishable

The auth domain SHALL provide concrete authentication failure errors for weak passwords with the stable code `WEAK_PASSWORD` and for reused passwords with the stable code `SAME_PASSWORD`, both preserving authentication-failure identity so existing use cases handle them without contract changes.

#### Scenario: Weak password is identified

- **WHEN** Supabase rejects a password update because the password is too weak
- **THEN** the gateway returns a weak-password authentication failure error whose code is `WEAK_PASSWORD`

#### Scenario: Reused password is identified

- **WHEN** Supabase rejects a password update because it matches the current password
- **THEN** the gateway returns a same-password authentication failure error whose code is `SAME_PASSWORD`

### Requirement: Provider and transport failures produce gateway errors

The gateway SHALL map provider errors other than expected authentication rejections, transport or availability failures, and unexpected thrown exceptions to a gateway error rather than an authentication rejection.

#### Scenario: Recovery request fails at provider

- **WHEN** Supabase fails to process a password recovery email request
- **THEN** the gateway returns a gateway error

#### Scenario: Sign-out fails at provider

- **WHEN** Supabase fails to sign out the current session
- **THEN** the gateway returns a gateway error

#### Scenario: Unexpected failure occurs during gateway operation

- **WHEN** a Supabase auth call throws an unexpected exception or fails due to transport or availability
- **THEN** the gateway returns a gateway error without throwing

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
