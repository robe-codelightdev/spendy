# Tasks

## 1. Domain error taxonomy

- [x] 1.1 Widen `AuthenticationFailedError.code` to `string` and add `WeakPasswordError` (`WEAK_PASSWORD`) and `SamePasswordError` (`SAME_PASSWORD`) subclasses in separate domain error files; verify `pnpm typecheck` passes.
- [x] 1.2 Add unit tests for the new password error classes covering code, name, and `instanceof AuthenticationFailedError`/`DomainError`; verify `pnpm test:unit` passes.

## 2. Supabase auth gateway

- [x] 2.1 Implement `SupabaseAuthGateway` in `src/features/auth/infrastructure/supabase-auth-gateway.ts` with a constructor-injected Supabase client covering all six `AuthGateway` operations, expected rejection mapping, weak/same password mapping, missing-session `getUser` to successful `null`, missing email to empty string, and unexpected thrown failures to `AuthGatewayError`; verify `pnpm typecheck` passes.
- [x] 2.2 Add unit tests in `tests/unit/features/auth/infrastructure/supabase-auth-gateway.test.ts` with a fake auth client covering success paths, invalid credentials/codes, weak and same password errors, password update without session, current-user lookup with and without session, missing provider email, provider/transport failures, and unexpected thrown exceptions; verify `pnpm test:unit` passes.
- [x] 2.3 Verify the dependency boundary by checking that no Supabase imports exist under `src/features/auth/domain/` or `src/features/auth/application/` and that only `infrastructure/` imports the gateway implementation; verify the search returns no violations.

## 3. Auth container and documentation

- [x] 3.1 Implement `src/features/auth/infrastructure/auth.container.ts` exporting an async `createAuthContainer()` factory that awaits `createSupabaseServerClient()`, builds one `SupabaseAuthGateway`, and wires authenticated-user lookup, logout, password reset request, and password update use cases; verify `pnpm typecheck` passes.
- [x] 3.2 Add unit tests in `tests/unit/features/auth/infrastructure/auth.container.test.ts` mocking the server client factory to verify each container creation gets a fresh client, all four gateway-only use cases are returned, and use cases delegate through the container's gateway; verify `pnpm test:unit` passes.
- [x] 3.3 Update `docs/architecture.md` to document the auth infrastructure gateway, password error codes, and the request-scoped async container factory convention; verify documented files and symbols exist in the implementation.

## 4. Integration verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` and verify all pass for the completed change.

## Workflow follow-up

- Archive the change after review and mark roadmap section 1.2 as done when archived.
