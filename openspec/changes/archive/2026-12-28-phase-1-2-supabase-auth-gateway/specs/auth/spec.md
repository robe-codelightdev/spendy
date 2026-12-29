# Spec Delta

## ADDED Requirements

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

The auth infrastructure SHALL provide an asynchronous per-request container factory that creates a fresh Supabase server client for each request and wires authenticated-user lookup, logout, password reset request, and password update use cases over a single auth gateway instance.

#### Scenario: Separate containers do not share a Supabase client

- **WHEN** the container factory is called for separate requests
- **THEN** each container creates its own Supabase server client and no client state is shared between requests

#### Scenario: Gateway-only auth use cases are wired

- **WHEN** a container is created
- **THEN** authenticated-user lookup, logout, password reset request, and password update use cases are available and share the container's auth gateway
