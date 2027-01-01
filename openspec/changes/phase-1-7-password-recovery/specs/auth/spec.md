# Spec Delta

## ADDED Requirements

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

The reset-password form SHALL collect a new password and a confirmation through password fields with password-manager-friendly autocomplete, validate required values, maximum length, and exact confirmation match without trimming passwords, and invoke the password update use case with the new password. Password strength policy SHALL remain delegated to Supabase. On success the action SHALL keep the session and redirect to `/dashboard`.

#### Scenario: Matching valid passwords update the password
- **WHEN** a visitor with a verified session submits matching non-empty passwords within the length limit
- **THEN** the action invokes the password update use case with the new password and redirects to `/dashboard`

#### Scenario: Invalid reset input returns field errors
- **WHEN** the new password is missing, exceeds the maximum length, or does not match the confirmation
- **THEN** the action returns field-level validation errors and does not invoke the password update use case

#### Scenario: Password strength is not enforced client-side
- **WHEN** the submitted matching password satisfies the local required, length, and match checks
- **THEN** the action forwards it to Supabase without applying additional local strength rules

### Requirement: Reset-password failures return user-safe feedback

The reset-password action SHALL fail closed without a verified session and SHALL map password update failures to safe localized outcomes: weak passwords to a weak-password message, reused passwords to a same-password message, invalid or expired sessions to an expired-link outcome, and provider or unexpected failures to a generic message without exposing internals or logging passwords.

#### Scenario: Weak password is reported specifically
- **WHEN** Supabase rejects the new password as weak
- **THEN** the form shows a localized weak-password message

#### Scenario: Reused password is reported specifically
- **WHEN** Supabase rejects the new password as matching the current password
- **THEN** the form shows a localized same-password message

#### Scenario: Expired recovery session is reported safely
- **WHEN** the password update fails because the session is missing, expired, or rejected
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

## MODIFIED Requirements

### Requirement: Auth UI messages use the auth namespace

The login page, password recovery and reset-password pages, protected dashboard placeholder, logout control, and callback error feedback SHALL resolve their localized copy from the `auth` i18n namespace, with complete `es` and `en` catalogs.

#### Scenario: Spanish auth messages are available
- **WHEN** the active locale is `es`
- **THEN** login, password recovery, reset-password, dashboard placeholder, logout, and callback error copy comes from the `es` auth catalog

#### Scenario: English auth messages are available
- **WHEN** the active locale is `en`
- **THEN** login, password recovery, reset-password, dashboard placeholder, logout, and callback error copy comes from the `en` auth catalog
