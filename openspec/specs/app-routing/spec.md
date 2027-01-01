# app-routing Specification

## Purpose

Provides canonical callable internal route builders so public, auth, and protected URLs are defined once and reused with safely encoded parameters.

## Requirements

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

### Requirement: Route builders encode optional query parameters

Route functions that accept optional query parameters SHALL omit absent or empty values and SHALL encode retained values as query parameters in the returned path.

#### Scenario: Login route includes encoded error and next values
- **WHEN** the login route function receives error `invalid_or_expired_link` and next `/dashboard?tab=x`
- **THEN** the returned path is `/auth/login` with query parameters `error=invalid_or_expired_link` and `next=%2Fdashboard%3Ftab%3Dx`

#### Scenario: Absent optional parameters are omitted
- **WHEN** optional query parameters are omitted or undefined
- **THEN** the returned path contains no query string

#### Scenario: Empty optional values are omitted
- **WHEN** optional query parameters are empty strings
- **THEN** the returned path contains no query string

### Requirement: Parameterized routes use callable builders with encoded segments

When a route requires dynamic path parameters, the shared route contract SHALL expose a callable builder that accepts those parameters explicitly and SHALL percent-encode each value as a single path segment.

#### Scenario: Dynamic segment value with reserved characters is encoded
- **WHEN** a parameterized route builder receives a value containing `/`, `?`, spaces, or non-ASCII characters
- **THEN** the value is percent-encoded within a single path segment and cannot alter the path or query structure

#### Scenario: Static builders keep the callable convention
- **WHEN** a static route function is invoked
- **THEN** it remains callable with no required arguments and returns its path
