# supabase-ssr Specification

## Purpose

Provides Supabase SSR clients and proxy session refresh so browser and server code share a cookie-backed auth session without each feature slice managing auth cookies directly.

## Requirements

### Requirement: Supabase public configuration is validated

The Supabase SSR infrastructure SHALL read the public project URL and publishable key from the environment and SHALL fail with an error that names the missing variables when either is absent or empty.

#### Scenario: Valid public configuration

- **WHEN** both the Supabase public URL and publishable key are defined and non-empty
- **THEN** the configuration helper returns both values for client creation

#### Scenario: Missing public configuration

- **WHEN** either the Supabase public URL or publishable key is absent or empty
- **THEN** client creation fails with an error naming the missing environment variable

### Requirement: Browser client uses the public Supabase session

The shared Supabase infrastructure SHALL provide a browser client configured with the public project credentials that persists the auth session in browser cookies shared with server-side requests.

#### Scenario: Create browser client from public configuration

- **WHEN** application browser code requests a Supabase client
- **THEN** the client is created with the configured public URL and publishable key and stores the session in cookies

### Requirement: Server client is request-scoped and cookie-backed

The shared Supabase infrastructure SHALL provide an async server client that reads the current request cookies, writes updated auth cookies when the cookie store is mutable, and tolerates a read-only cookie store without throwing during Server Component rendering.

#### Scenario: Read and refresh cookies in a mutable context

- **WHEN** server code creates a client within a Server Action or Route Handler and Supabase updates the session
- **THEN** the client reads the request cookies and writes the updated auth cookies through the cookie store

#### Scenario: Tolerate read-only cookie store in Server Components

- **WHEN** server code creates a client during Server Component rendering where cookies cannot be written
- **THEN** cookie write attempts do not throw and session refresh remains the responsibility of the proxy

### Requirement: Proxy refreshes the Supabase session

The application SHALL run a proxy on application routes that creates a request-scoped Supabase client, triggers session refresh before the response is committed, and copies any refreshed auth cookies and their cache-control headers onto the outgoing response. The proxy SHALL exclude Next.js internals and static image assets and SHALL NOT perform redirects or authentication decisions.

#### Scenario: Refresh session cookies during a request

- **WHEN** a request reaches the proxy with an existing Supabase session that needs refreshing
- **THEN** the proxy refreshes the session and propagates the updated auth cookies and cache-control headers to the response

#### Scenario: Pass through without authenticated session

- **WHEN** a request reaches the proxy without an authenticated session
- **THEN** the proxy allows the request to continue without redirecting or rejecting it

#### Scenario: Skip internal and static asset requests

- **WHEN** a request targets a Next.js internal asset, `favicon.ico`, or a static image file
- **THEN** the proxy does not run for that request
