# protected-shell Specification

## Purpose

Protects the authenticated application area with server-verified access control, reusable authentication helpers, and safe transitions between public and protected routes.

## Requirements

### Requirement: Protected route group requires a server-verified user

The protected route group SHALL render protected pages only after a server-verified authenticated-user lookup succeeds; when no user exists or the lookup fails, the guard SHALL redirect to `/auth/login`.

#### Scenario: Verified user reaches a protected page
- **WHEN** the authenticated-user lookup returns a valid user for a protected request
- **THEN** the protected layout renders its shell and the requested protected page

#### Scenario: Missing session redirects to login
- **WHEN** the authenticated-user lookup returns no user
- **THEN** the request redirects to `/auth/login`

#### Scenario: Lookup failure fails closed
- **WHEN** the authenticated-user lookup returns an error
- **THEN** the request redirects to `/auth/login` instead of rendering protected content

### Requirement: Protected guard preserves a safe next destination

When redirecting an unauthenticated request from the protected area, the guard SHALL include the requested internal path as a `next` query parameter only after validating it as a safe relative path; unsafe or missing path metadata SHALL be omitted.

#### Scenario: Guard includes requested protected path
- **WHEN** an unauthenticated request targets `/dashboard?tab=x` and path metadata is available
- **THEN** the guard redirects to `/auth/login?next=%2Fdashboard%3Ftab%3Dx`

#### Scenario: Unsafe path metadata is omitted
- **WHEN** path metadata is an absolute URL, protocol-relative path, backslash-containing value, control-character value, or auth callback path
- **THEN** the guard redirects to `/auth/login` without a `next` parameter

#### Scenario: Missing path metadata still redirects
- **WHEN** no path metadata header is present on an unauthenticated protected request
- **THEN** the guard redirects to `/auth/login`

### Requirement: Proxy forwards request pathname metadata without authorizing

The proxy SHALL attach the current request pathname and query string to an internal `x-pathname` request header for downstream server code while continuing to perform no authorization decisions and no auth redirects; any inbound `x-pathname` value SHALL be overwritten.

#### Scenario: Request pathname and query are forwarded
- **WHEN** a request for `/dashboard?tab=x` passes through the proxy
- **THEN** downstream server code receives `x-pathname` equal to `/dashboard?tab=x`

#### Scenario: Client-supplied pathname header is overwritten
- **WHEN** a client request includes an `x-pathname` header
- **THEN** downstream server code receives the actual request pathname instead of the supplied value

#### Scenario: Proxy performs no auth redirect
- **WHEN** an unauthenticated request targets a protected route
- **THEN** the proxy forwards the request without an auth redirect and the protected guard handles the redirect

### Requirement: Reusable authenticated-user helper protects server consumers

The system SHALL provide a reusable server-side authenticated-user helper backed by the auth container that verifies the current user through the server-verified lookup and fails closed for pages and server mutations without relying on cookie presence alone.

#### Scenario: Verified user is returned to the consumer
- **WHEN** the helper is invoked with an active verified session
- **THEN** it returns the validated authenticated user

#### Scenario: Render context redirects when unauthenticated
- **WHEN** a page or layout uses the helper and no verified user exists
- **THEN** it redirects to `/auth/login` without rendering protected content

#### Scenario: Mutation context refuses unauthenticated work
- **WHEN** a Server Action uses the helper and no verified user exists or verification fails
- **THEN** the action rejects the operation without performing privileged work

### Requirement: Protected dashboard placeholder is the authenticated landing

The protected route group SHALL provide a dashboard placeholder at `/dashboard` that renders inside the protected shell with localized placeholder content and a logout control.

#### Scenario: Authenticated user opens dashboard
- **WHEN** a verified user requests `/dashboard`
- **THEN** the protected shell renders the dashboard placeholder and logout control

#### Scenario: New protected routes inherit the guard and shell
- **WHEN** a new page is added under the protected route group
- **THEN** `/dashboard` and that page share the protected layout guard and shell

### Requirement: Authenticated visitors are redirected from public entry routes

The public welcome page at `/` SHALL remain accessible without authentication; verified authenticated visitors on `/` or `/auth/login` SHALL be redirected to `/dashboard`, while unauthenticated or unverifiable visitors SHALL see the public welcome or login content.

#### Scenario: Authenticated visitor on root is redirected to dashboard
- **WHEN** a verified authenticated user requests `/`
- **THEN** the request redirects to `/dashboard`

#### Scenario: Authenticated visitor on login is redirected to dashboard
- **WHEN** a verified authenticated user requests `/auth/login`
- **THEN** the request redirects to `/dashboard`

#### Scenario: Public root remains available without a session
- **WHEN** an unauthenticated visitor requests `/`
- **THEN** the public welcome content renders without redirect

#### Scenario: Welcome page remains public when session lookup fails
- **WHEN** the session lookup fails on `/`
- **THEN** the public welcome content renders without redirect

#### Scenario: Login page remains available when no verified user exists
- **WHEN** an unauthenticated visitor or failed session lookup requests `/auth/login`
- **THEN** the login page renders without redirect
