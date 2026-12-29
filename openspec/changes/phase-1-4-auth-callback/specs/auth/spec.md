# Spec Delta

## ADDED Requirements

### Requirement: Auth callback route completes sign-in and redirects safely

The `GET /auth/callback` route SHALL exchange the supplied authorization code and provision the initial profile through the auth callback use case, redirecting to a validated internal `next` path or `/` on success. When the authorization code is missing, the route SHALL NOT invoke the use case and SHALL redirect to the login error outcome.

#### Scenario: Valid code with safe next path

- **WHEN** the callback receives a valid authorization code and a safe internal `next` path such as `/reset-password`
- **THEN** the route completes the callback and redirects to `/reset-password`

#### Scenario: Valid code without next path

- **WHEN** the callback receives a valid authorization code and no `next` parameter
- **THEN** the route completes the callback and redirects to `/`

#### Scenario: Missing authorization code

- **WHEN** the callback request has no `code` parameter
- **THEN** the route does not invoke the callback use case and redirects to the login error outcome with public code `missing_code`

#### Scenario: Unsafe next path falls back to root

- **WHEN** the callback receives a successful authorization code and an absolute, protocol-relative, backslash-containing, or control-character-containing `next` value
- **THEN** the route ignores the supplied value and redirects to `/`

#### Scenario: Self-referential callback next path is rejected

- **WHEN** the callback receives a successful authorization code and `next` targets `/auth/callback`
- **THEN** the route rejects the value and redirects to `/` instead of re-entering the callback route

### Requirement: Auth callback failures redirect with public error codes

The auth callback route SHALL redirect failures to `/login?error=<public-code>` using only a closed set of public codes derived from the failure category. The route SHALL NOT expose internal error messages, provider details, authorization codes, or tokens in the redirect target.

#### Scenario: Invalid or expired authorization code

- **WHEN** the auth gateway rejects the authorization code as invalid or expired
- **THEN** the route redirects to `/login?error=invalid_or_expired_link`

#### Scenario: Auth provider unavailable or transport failure

- **WHEN** the auth gateway returns a gateway error while exchanging the code
- **THEN** the route redirects to `/login?error=auth_unavailable`

#### Scenario: Invalid authenticated identity

- **WHEN** the exchanged user identity fails domain validation
- **THEN** the route redirects to `/login?error=invalid_account`

#### Scenario: Initial profile provisioning failure

- **WHEN** the callback fails while provisioning the initial profile, including unavailable base currency
- **THEN** the route redirects to `/login?error=profile_setup_failed`

#### Scenario: Unexpected callback failure

- **WHEN** an unexpected exception occurs while handling the callback
- **THEN** the route redirects to `/login?error=unexpected_error`

#### Scenario: Provider-reported callback error

- **WHEN** the callback request has no code and Supabase reports a provider error such as an expired link
- **THEN** the route redirects to `/login?error=invalid_or_expired_link`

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
