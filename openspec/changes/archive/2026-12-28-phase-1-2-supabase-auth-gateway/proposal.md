# Proposal

## Why

Phase 1.1 delivered the infrastructure-agnostic auth core, but nothing yet connects those use cases to Supabase. Implementing the Supabase auth gateway and a request-scoped auth container now turns the tested auth use cases into runnable application behavior while keeping Supabase and Next.js details inside `infrastructure/`.

## What Changes

- Add `SupabaseAuthGateway` under `src/features/auth/infrastructure/` implementing the existing `AuthGateway` port over the request-scoped Supabase server client injected through its constructor.
- Translate Supabase auth outcomes into the shared `Result` contract: successful responses to authenticated user records or `void`, missing sessions in `getUser()` to a successful `null`, expected authentication rejections to typed auth errors, and provider, transport, or unexpected failures to `AuthGatewayError`.
- Treat missing user emails as empty strings during gateway mapping so domain validation in `AuthUser.create` rejects invalid identities instead of infrastructure inventing another rule.
- Extend the auth domain error taxonomy with concrete `WeakPasswordError` (`WEAK_PASSWORD`) and `SamePasswordError` (`SAME_PASSWORD`) subclasses of `AuthenticationFailedError`, widening the base `code` property to `string` so subclasses can carry distinct stable codes for UI messaging.
- Add `src/features/auth/infrastructure/auth.container.ts` with an async per-request `createAuthContainer()` factory that creates the Supabase server client, builds `SupabaseAuthGateway`, and wires the four use cases that do not require `ProfileProvisioner`: authenticated-user lookup, logout, password reset request, and password update.
- Add unit tests for gateway behavior, Supabase error mapping, error code identity, and container wiring.
- Update `docs/architecture.md` to document the auth infrastructure and request-scoped container convention.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: Add requirements for the Supabase auth gateway adapter, expected-failure mapping (including weak-password and same-password errors), server-verified current-user handling, and request-scoped auth container wiring.

## Impact

- Affected code: new files under `src/features/auth/infrastructure/`, new auth domain error files, a small widening of `AuthenticationFailedError.code`, mirrored Vitest suites under `tests/unit/features/auth/`, and `docs/architecture.md`.
- Dependencies: no new packages; reuses `@supabase/supabase-js` already installed and the existing Supabase SSR server client.
- No changes to routes, Server Actions, UI, i18n catalogs, database schema, or profile provisioning; those arrive in Phase 1.3-1.6.
