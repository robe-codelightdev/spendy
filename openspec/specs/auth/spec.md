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

### Requirement: Auth callback route completes sign-in and redirects safely

The `GET /auth/callback` route SHALL exchange the supplied authorization code and provision the initial profile through the auth callback use case, redirecting to a validated internal `next` path or the authenticated root (`/dashboard`) on success. When the authorization code is missing, the route SHALL NOT invoke the use case and SHALL redirect to the login error outcome.

#### Scenario: Valid code with safe next path

- **WHEN** the callback receives a valid authorization code and a safe internal `next` path such as `/reset-password`
- **THEN** the route completes the callback and redirects to `/reset-password`

#### Scenario: Valid code without next path

- **WHEN** the callback receives a valid authorization code and no `next` parameter
- **THEN** the route completes the callback and redirects to `/dashboard`

#### Scenario: Missing authorization code

- **WHEN** the callback request has no `code` parameter
- **THEN** the route does not invoke the callback use case and redirects to `/auth/login?error=missing_code`

#### Scenario: Unsafe next path falls back to root

- **WHEN** the callback receives a successful authorization code and an absolute, protocol-relative, backslash-containing, or control-character-containing `next` value
- **THEN** the route ignores the supplied value and redirects to the authenticated root `/dashboard`

#### Scenario: Self-referential callback next path is rejected

- **WHEN** the callback receives a successful authorization code and `next` targets `/auth/callback`
- **THEN** the route rejects the value and redirects to `/dashboard` instead of re-entering the callback route

### Requirement: Auth callback failures redirect with public error codes

The auth callback route SHALL redirect failures to `/auth/login?error=<public-code>` using only a closed set of public codes derived from the failure category. The route SHALL NOT expose internal error messages, provider details, authorization codes, or tokens in the redirect target.

#### Scenario: Invalid or expired authorization code

- **WHEN** the auth gateway rejects the authorization code as invalid or expired
- **THEN** the route redirects to `/auth/login?error=invalid_or_expired_link`

#### Scenario: Auth provider unavailable or transport failure

- **WHEN** the auth gateway returns a gateway error while exchanging the code
- **THEN** the route redirects to `/auth/login?error=auth_unavailable`

#### Scenario: Invalid authenticated identity

- **WHEN** the exchanged user identity fails domain validation
- **THEN** the route redirects to `/auth/login?error=invalid_account`

#### Scenario: Initial profile provisioning failure

- **WHEN** the callback fails while provisioning the initial profile, including unavailable base currency
- **THEN** the route redirects to `/auth/login?error=profile_setup_failed`

#### Scenario: Unexpected callback failure

- **WHEN** an unexpected exception occurs while handling the callback
- **THEN** the route redirects to `/auth/login?error=unexpected_error`

#### Scenario: Provider-reported callback error

- **WHEN** the callback request has no code and Supabase reports a provider error such as an expired link
- **THEN** the route redirects to `/auth/login?error=invalid_or_expired_link`

### Requirement: Public callback error codes have a safe fallback

The auth presentation layer SHALL expose a closed set of public callback error codes (`missing_code`, `invalid_or_expired_link`, `auth_unavailable`, `invalid_account`, `profile_setup_failed`, `unexpected_error`) and SHALL resolve missing, unknown, or manipulated values to a generic fallback outcome without displaying the supplied query text.

#### Scenario: Known public error code is recognized

- **WHEN** a login surface receives a callback error value from the closed public code set
- **THEN** the corresponding public error code is resolved

#### Scenario: Manipulated error code falls back generically

- **WHEN** a user changes the `error` query parameter to an unknown or arbitrary value
- **THEN** the value is not recognized as a public callback code and the generic fallback outcome is used

#### Scenario: Missing error parameter uses generic fallback

- **WHEN** no `error` query parameter is present
- **THEN** the resolver reports no specific public callback code so the generic fallback message applies

### Requirement: Auth callback failures are observable with detailed causes

The auth callback flow SHALL record structured observability entries for callback failures, including the classified reason and typed internal error code, error name, and error message. Observability entries SHALL NOT include authorization codes, passwords, or session tokens, while redirects expose only the public error code.

#### Scenario: Typed callback failure is recorded

- **WHEN** the callback use case returns a typed failure such as an authentication failure or profile provisioning error
- **THEN** an error observability entry records the operation, public/classified cause, and internal error code, name, and message

#### Scenario: Missing code is recorded

- **WHEN** the callback request has no authorization code
- **THEN** an error observability entry records the missing-code reason without attempting token exchange

#### Scenario: Authorization code is not logged

- **WHEN** the callback processes a request with an authorization code
- **THEN** observability entries do not contain the authorization code value

### Requirement: Failed post-authentication steps close the created session

After the auth gateway successfully creates a session, if identity validation or initial profile provisioning fails, the callback and password login use cases SHALL attempt to sign out that session as best-effort cleanup and SHALL return the original failure. If the cleanup sign-out fails, the original failure SHALL still be returned and the cleanup failure SHALL be recorded through observability.

#### Scenario: Callback provisioning failure signs out session

- **WHEN** code exchange succeeds but initial profile provisioning fails
- **THEN** the callback use case calls auth gateway sign-out and returns the original provisioning error

#### Scenario: Callback invalid identity signs out session

- **WHEN** code exchange succeeds but the authenticated user identity is invalid
- **THEN** the callback use case calls auth gateway sign-out and returns the invalid auth user error

#### Scenario: Password login provisioning failure signs out session

- **WHEN** password sign-in succeeds but initial profile provisioning fails
- **THEN** the login use case calls auth gateway sign-out and returns the original provisioning error

#### Scenario: Cleanup sign-out failure preserves original error

- **WHEN** cleanup sign-out fails after a post-authentication validation or provisioning failure
- **THEN** the use case still returns the original failure and records the cleanup failure through observability

#### Scenario: Authentication failure does not sign out

- **WHEN** the initial gateway authentication or code exchange fails before a session is created
- **THEN** the use case does not call cleanup sign-out and returns the gateway failure

### Requirement: Login page authenticates with email and password

For unauthenticated visitors, the `/auth/login` page SHALL present a mobile-first email and password form whose Server Action validates input with a Zod schema and authenticates through the auth container's password sign-in use case.

#### Scenario: Valid credentials redirect to dashboard by default
- **WHEN** the login Server Action validates credentials and password sign-in succeeds without a safe `next` target
- **THEN** the action redirects to `/dashboard`

#### Scenario: Valid credentials honor a safe next target
- **WHEN** the login Server Action succeeds and `/auth/login` received a safe internal `next` target
- **THEN** the action redirects to that validated target instead of `/dashboard`

#### Scenario: Invalid input returns field errors without authenticating
- **WHEN** the submitted email or password is missing or invalid
- **THEN** the action returns field-level validation errors and does not invoke the password sign-in use case

#### Scenario: Authentication failure returns a user-safe error
- **WHEN** the password sign-in use case returns an authentication failure
- **THEN** the form shows a generic localized invalid-credentials message without revealing account existence or provider details

#### Scenario: Provisioning failure returns a user-safe error
- **WHEN** the password sign-in use case returns a profile provisioning failure
- **THEN** the form shows a localized account setup failure message and does not report success

#### Scenario: Unexpected failure returns a generic error
- **WHEN** the login Server Action fails unexpectedly
- **THEN** the form shows a generic localized error without exposing internal details

### Requirement: Login page resolves public callback errors safely

The `/auth/login` page SHALL interpret the `error` query parameter using the closed set of public callback error codes and SHALL display the matching localized message or a generic fallback without displaying the raw query value.

#### Scenario: Known callback error code shows its message
- **WHEN** `/auth/login` receives a known public callback error code such as `invalid_or_expired_link`
- **THEN** the page displays the localized message for that code

#### Scenario: Unknown error value shows a generic fallback
- **WHEN** `/auth/login` receives an unknown or manipulated `error` value
- **THEN** the page displays the generic callback error message and does not echo the raw value

#### Scenario: Missing error parameter shows no callback error
- **WHEN** `/auth/login` receives no `error` query parameter
- **THEN** no callback error message is displayed

### Requirement: Logout control ends the session and returns to login

Submitting the logout control SHALL end the current session through the auth logout use case, redirect to `/auth/login` when sign-out succeeds, and return a user-safe failure without redirecting when sign-out fails.

#### Scenario: Successful logout redirects to login
- **WHEN** the user submits the logout control and the logout use case succeeds
- **THEN** the session ends and the action redirects to `/auth/login`

#### Scenario: Logout failure reports a safe error
- **WHEN** the logout use case returns a failure
- **THEN** the dashboard remains available, shows a localized user-safe error message, and no success redirect occurs

#### Scenario: Logout failure does not expose internals
- **WHEN** the logout use case returns a typed or unexpected failure
- **THEN** the displayed feedback contains no internal error code, provider detail, or token

### Requirement: Login page links to password recovery

The `/auth/login` page SHALL present a localized recovery link that navigates to `/auth/recover` without altering the existing sign-in form behavior.

#### Scenario: Unauthenticated visitor sees the recovery link
- **WHEN** an unauthenticated visitor opens `/auth/login`
- **THEN** the page displays a localized link to `/auth/recover`

### Requirement: Password recovery page requests a recovery email

The `/auth/recover` page SHALL let unauthenticated visitors submit an email through a mobile-first form whose Server Action validates the email and invokes the password recovery use case with the configured public app origin and a redirect target pointing to `/auth/callback` with `next=/auth/reset-password`.

#### Scenario: Valid recovery request uses the callback redirect target
- **WHEN** a visitor submits a valid email on `/auth/recover`
- **THEN** the action invokes the password recovery use case with the trimmed email and an absolute redirect URL to `/auth/callback` carrying `next=/auth/reset-password`

#### Scenario: Invalid recovery email returns field errors
- **WHEN** the submitted recovery email is missing, malformed, or exceeds the email length limit
- **THEN** the action returns field-level validation errors and does not invoke the password recovery use case

#### Scenario: Recovery provider failure returns a safe error
- **WHEN** the password recovery use case fails or the action fails unexpectedly
- **THEN** the action returns a generic localized failure state without exposing provider details or throwing

### Requirement: Password recovery feedback avoids account enumeration

The recovery form SHALL display a neutral confirmation after an accepted recovery request that does not reveal whether the email belongs to an existing account, and SHALL avoid echoing internal error details in failure feedback.

#### Scenario: Accepted request shows neutral confirmation
- **WHEN** the recovery request completes successfully
- **THEN** the form shows a localized confirmation that does not confirm or deny account existence

### Requirement: Recovery entry redirects authenticated visitors

The `/auth/recover` page SHALL redirect visitors with a server-verified authenticated user to `/dashboard`, and SHALL render the recovery page when no verified user is present or the lookup fails.

#### Scenario: Authenticated visitor is redirected
- **WHEN** a verified authenticated visitor opens `/auth/recover`
- **THEN** the page redirects to `/dashboard`

#### Scenario: Lookup failure does not block recovery
- **WHEN** the session lookup fails while opening `/auth/recover`
- **THEN** the recovery page renders normally

### Requirement: Reset-password page requires a verified session

The `/auth/reset-password` page SHALL verify the session server-side. With a verified session it SHALL render the mobile-first password update form; without one it SHALL NOT render the form and SHALL show a localized invalid or expired link state with a call to action to `/auth/recover`. The page SHALL NOT redirect authenticated recovery sessions to `/dashboard`.

#### Scenario: Authenticated recovery session sees the form
- **WHEN** a visitor with a verified session opens `/auth/reset-password`
- **THEN** the page renders the password update form

#### Scenario: Missing or expired session shows recovery guidance
- **WHEN** a visitor without a verified session opens `/auth/reset-password`
- **THEN** the page shows the invalid or expired link state and a call to action to `/auth/recover` instead of the form

### Requirement: Reset-password form updates the password with confirmation

The reset-password form SHALL collect a new password and a confirmation through password fields with password-manager-friendly autocomplete, validate required values, maximum length, and exact confirmation match without trimming passwords, and invoke the password update use case with the new password. Password strength policy SHALL remain delegated to Supabase. On success the use case SHALL revoke all other sessions while keeping the current session, and the action SHALL redirect to `/dashboard`.

#### Scenario: Matching valid passwords update the password
- **WHEN** a visitor with a verified session submits matching non-empty passwords within the length limit
- **THEN** the action invokes the password update use case with the new password, revokes other sessions, and redirects to `/dashboard`

#### Scenario: Other-session revocation failure does not undo the password update
- **WHEN** the password update succeeds but revoking other sessions fails
- **THEN** the current session remains active, the failure is logged without sensitive input, and the action still redirects to `/dashboard`

#### Scenario: Invalid reset input returns field errors
- **WHEN** the new password is missing, exceeds the maximum length, or does not match the confirmation
- **THEN** the action returns field-level validation errors and does not invoke the password update use case

#### Scenario: Password strength is not enforced client-side
- **WHEN** the submitted matching password satisfies the local required, length, and match checks
- **THEN** the action forwards it to Supabase without applying additional local strength rules

### Requirement: Reset-password failures return user-safe feedback

The reset-password action SHALL fail closed without a verified session and SHALL map password update failures to safe localized outcomes: weak passwords to a weak-password message, reused passwords to a same-password message, reauthentication-required rejections to a dedicated reauthentication outcome after clearing the current session locally, invalid or expired sessions to an expired-link outcome, and provider or unexpected failures to a generic message without exposing internals or logging passwords.

#### Scenario: Weak password is reported specifically
- **WHEN** Supabase rejects the new password as weak
- **THEN** the form shows a localized weak-password message

#### Scenario: Reused password is reported specifically
- **WHEN** Supabase rejects the new password as matching the current password
- **THEN** the form shows a localized same-password message

#### Scenario: Reauthentication-required rejection allows requesting a new link
- **WHEN** Supabase rejects the password update because reauthentication is required or invalid
- **THEN** the action clears only the current session locally, the form shows a localized reauthentication-required message with the recovery call to action, and `/auth/recover` is reachable without manually signing out

#### Scenario: Expired recovery session is reported safely
- **WHEN** the password update fails because the session is missing or expired
- **THEN** the form shows a localized expired or invalid link outcome without redirecting to `/dashboard`

#### Scenario: Missing session fails closed
- **WHEN** the reset action is invoked without a verified session
- **THEN** the action does not invoke the password update use case and returns the expired-link outcome

#### Scenario: Unexpected failure does not leak sensitive input
- **WHEN** the reset action fails unexpectedly
- **THEN** the form shows a generic localized error and observability entries do not contain the submitted password

### Requirement: Callback link failures use recovery-compatible wording

Callback error feedback for missing, invalid, or expired auth links SHALL be phrased so it applies to both sign-in and password recovery links without assuming the link was a sign-in attempt, while preserving safe handling of unknown or manipulated error codes.

#### Scenario: Expired recovery link message is not sign-in specific
- **WHEN** a recovery link fails and the login page receives the public invalid-or-expired error code
- **THEN** the displayed localized message describes an invalid or expired link without saying it was a sign-in link

#### Scenario: Manipulated error still falls back generically
- **WHEN** the error query value is unknown or manipulated
- **THEN** the login page still displays the generic localized fallback without echoing the raw value

### Requirement: Auth UI messages use the auth namespace

The login page, password recovery and reset-password pages, protected dashboard placeholder, logout control, and callback error feedback SHALL resolve their localized copy from the `auth` i18n namespace, with complete `es` and `en` catalogs.

#### Scenario: Spanish auth messages are available
- **WHEN** the active locale is `es`
- **THEN** login, password recovery, reset-password, dashboard placeholder, logout, and callback error copy comes from the `es` auth catalog

#### Scenario: English auth messages are available
- **WHEN** the active locale is `en`
- **THEN** login, password recovery, reset-password, dashboard placeholder, logout, and callback error copy comes from the `en` auth catalog
