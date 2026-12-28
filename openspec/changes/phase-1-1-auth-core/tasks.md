# Tasks

## 1. Auth domain and ports

- [x] 1.1 Add `AuthUser` in `src/features/auth/domain/auth-user.entity.ts` with a result-returning factory validating non-empty UUID identifiers and valid non-empty emails, plus `InvalidAuthUserError` in `src/features/auth/domain/invalid-auth-user.error.ts`; verify `tests/unit/features/auth/domain/auth-user.entity.test.ts` covers valid creation, email trimming, invalid identifier/email rejection, and error identity.
- [x] 1.2 Add concrete auth errors `AuthenticationFailedError`, `AuthGatewayError`, and `ProfileProvisioningError` under `src/features/auth/domain/` with stable `DomainError` codes and unit tests covering inheritance, name, code, and message.
- [x] 1.3 Add output ports `AuthGateway` in `src/features/auth/application/ports/auth-gateway.port.ts` and `ProfileProvisioner` in `src/features/auth/application/ports/profile-provisioner.port.ts` with `Result`-based async contracts for password sign-in, password recovery email request, password update, sign-out, code exchange, server-verified current-user lookup, and idempotent initial profile provisioning; verify `pnpm typecheck` passes with no external imports in `domain/`.

## 2. Auth use cases and tests

- [x] 2.1 Add DTO files and `LoginWithPasswordUseCase` in `src/features/auth/application/use-cases/login-with-password.use-case.ts` orchestrating gateway sign-in followed by profile provisioning; verify unit tests cover success, credential failure without provisioning, and provisioning failure propagation.
- [x] 2.2 Add `RequestPasswordResetUseCase` and `UpdatePasswordUseCase` under `src/features/auth/application/use-cases/` delegating to the auth gateway; verify unit tests cover success, failure propagation, and forwarded inputs.
- [x] 2.3 Add `LogoutUseCase` under `src/features/auth/application/use-cases/` delegating to the auth gateway; verify unit tests cover success and failure propagation.
- [x] 2.4 Add `CompleteAuthCallbackUseCase` in `src/features/auth/application/use-cases/complete-auth-callback.use-case.ts` orchestrating code exchange followed by profile provisioning; verify unit tests cover success, exchange failure without provisioning, and provisioning failure propagation.
- [x] 2.5 Add `GetAuthenticatedUserUseCase` in `src/features/auth/application/use-cases/get-authenticated-user.use-case.ts` returning a validated user, `null` for no session, or a typed failure, rejecting invalid gateway user identities as `InvalidAuthUserError`; verify unit tests cover all outcomes.
- [x] 2.6 Keep port fakes under `tests/unit/features/auth/` and verify call-order assertions confirm login and callback only provision profiles after successful authentication.

## 3. Documentation and verification

- [x] 3.1 Update `docs/architecture.md` to document the `auth` feature core (`domain` and `application/{ports,dtos,use-cases}`) and its dependency boundaries; verify the documented paths match the implemented files.
- [x] 3.2 Inspect new files for dependency direction, explicit imports, one primary class/interface per file, no barrel files, English-only identifiers/comments, and mirrored tests; verify `pnpm lint` passes.
- [x] 3.3 Run `pnpm typecheck`, `pnpm test:unit`, and `pnpm test:coverage`; verify all pass with the new auth core suites and coverage thresholds.

## Workflow follow-up

- Archive `phase-1-1-auth-core` after review and verification are satisfied, and mark Phase 1.1 done in `docs/implementation-roadmap.md`.
