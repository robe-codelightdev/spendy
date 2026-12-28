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
