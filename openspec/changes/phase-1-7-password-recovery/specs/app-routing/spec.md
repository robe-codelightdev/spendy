# Spec Delta

## MODIFIED Requirements

### Requirement: Centralized internal route builders

The application SHALL expose a shared route contract whose route functions return relative internal paths for the public welcome route (`/`), the auth login, recovery, reset-password, and callback routes (`/auth/login`, `/auth/recover`, `/auth/reset-password`, `/auth/callback`), and the protected dashboard route (`/dashboard`).

#### Scenario: Static routes return canonical paths
- **WHEN** the public welcome, auth recovery, auth reset-password, auth callback, or protected dashboard route function is called without parameters
- **THEN** it returns `/`, `/auth/recover`, `/auth/reset-password`, `/auth/callback`, or `/dashboard` respectively

#### Scenario: Login route returns its canonical base path
- **WHEN** the login route function is called without parameters
- **THEN** it returns `/auth/login`

#### Scenario: Route paths remain internal and relative
- **WHEN** any route function returns a path
- **THEN** the path starts with `/` and contains no scheme or host
