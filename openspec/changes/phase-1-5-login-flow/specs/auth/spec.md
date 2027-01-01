# Spec Delta

## ADDED Requirements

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

### Requirement: Auth UI messages use the auth namespace

The login page, protected dashboard placeholder, logout control, and callback error feedback SHALL resolve their localized copy from the `auth` i18n namespace, with complete `es` and `en` catalogs.

#### Scenario: Spanish auth messages are available
- **WHEN** the active locale is `es`
- **THEN** login, dashboard placeholder, logout, and callback error copy comes from the `es` auth catalog

#### Scenario: English auth messages are available
- **WHEN** the active locale is `en`
- **THEN** login, dashboard placeholder, logout, and callback error copy comes from the `en` auth catalog

## MODIFIED Requirements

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
