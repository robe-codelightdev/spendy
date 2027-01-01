# Tasks

## 1. Route Contract and Callback Updates

- [x] 1.1 Create `src/shared/presentation/routes.ts` with callable route builders for `/`, `/auth/login` (optional encoded `error`/`next`), `/auth/callback`, and `/dashboard`, plus segment-encoding support for future dynamic builders; verify `tests/unit/shared/presentation/routes.test.ts` covers canonical paths, relative-only output, query encoding/omission, and segment encoding.
- [x] 1.2 Update `src/app/auth/callback/route.ts` and `src/features/auth/presentation/safe-redirect-path.ts` to use the route builders for `/auth/login` failures and `/dashboard` default/fallback destinations; verify updated `tests/unit/app/auth/callback/route.test.ts` and `tests/unit/features/auth/presentation/safe-redirect-path.test.ts` pass.
- [x] 1.3 Document the route-builder convention in `docs/coding-conventions.md` and the shared route module in `docs/architecture.md`; verify both documents reference `src/shared/presentation/routes.ts` and the new auth/dashboard paths.

## 2. i18n Catalogs and UI Foundation

- [x] 2.1 Add `src/shared/infrastructure/i18n/messages/es/auth.json` and `en/auth.json` with login, callback-error, dashboard placeholder, and logout copy; mount the `auth` namespace in `request.ts` and extend `i18n.d.ts`; verify with a catalog parity unit test (`tests/unit/shared/infrastructure/i18n/auth-messages.test.ts`) and `pnpm typecheck`.
- [x] 2.2 Update `src/app/layout.tsx` to use Plus Jakarta Sans and Spendy metadata, and define the prototype-derived semantic tokens/radii in `src/app/globals.css`; verify `pnpm lint` and `pnpm typecheck` pass and the root layout exposes the font variable and token classes.

## 3. Proxy Path Metadata Forwarding

- [x] 3.1 Update `src/proxy.ts` and `src/shared/infrastructure/supabase/update-session.ts` to set/forward the internal `x-pathname` header (`pathname + search`), overwriting inbound values and preserving the header alongside refreshed cookies; verify tests covering forwarded path, client-header overwrite, and cookie-refresh/no-refresh paths pass (`tests/unit/proxy.test.ts`, `tests/unit/shared/infrastructure/supabase/update-session.test.ts`).
- [x] 3.2 Update `docs/pwa-security.md` and the Supabase SSR/proxy section of `docs/architecture.md` to document `x-pathname` metadata forwarding while keeping the rule that the proxy makes no auth decisions or redirects; verify both docs reflect the new header behavior and unchanged guard ownership.

## 4. Protected Shell, Authenticated Helper, Dashboard, and Logout

- [x] 4.1 Implement `src/features/auth/presentation/require-authenticated-user.ts` backed by `createAuthContainer().getAuthenticatedUserUseCase` with per-render memoization and safe `next` redirect handling; verify `tests/unit/features/auth/presentation/require-authenticated-user.test.ts` covers verified user, missing session redirect, lookup failure fail-closed, safe/unsafe `next`, and memoized lookup.
- [x] 4.2 Add `src/app/(protected)/layout.tsx` with the server-verified guard, `x-pathname`-based `next` redirect, `instant = false` cache-components opt-out, and a minimal protected shell; verify via passing guard helper tests, `pnpm typecheck`, and the layout structure renders children only after verification.
- [x] 4.3 Implement the logout action and client logout form in `src/features/auth/presentation/` using `logoutUseCase`, redirecting to `/auth/login` on success and showing safe localized feedback on failure; verify `tests/unit/features/auth/presentation/logout-action.test.ts` covers success redirect, typed failure, and unexpected failure without internal details.
- [x] 4.4 Add the public welcome page at `src/app/page.tsx` and a reusable authenticated-visitor redirect helper for `/` and `/auth/login`, redirecting verified users to `/dashboard` while failing open to public content on missing session or lookup error; verify helper unit tests cover authenticated redirect, unauthenticated rendering, and lookup-error fallback.
- [x] 4.5 Add `src/app/(protected)/dashboard/page.tsx` as the localized dashboard placeholder with the logout control; verify `pnpm typecheck` passes and `/dashboard` is nested under the protected layout group with no duplicate guard logic.
- [x] 4.6 Update `docs/architecture.md` (protected layout, helper, dashboard, logout, route groups) and `docs/pwa-security.md` (helper/data verification remains required beyond the layout guard); verify both docs describe the layered guard model and `/dashboard` placement.

## 5. Login Flow

- [x] 5.1 Implement `src/features/auth/presentation/login.schema.ts` with Zod validation for trimmed valid email and non-empty bounded password; verify `tests/unit/features/auth/presentation/login-schema.test.ts` covers valid input, invalid email, empty password, and length bounds.
- [x] 5.2 Implement the login Server Action in `src/features/auth/presentation/auth.actions.ts` using the auth container, safe `next` validation, and safe localized error mapping; verify `tests/unit/features/auth/presentation/login-action.test.ts` covers default/next success redirects, validation without use-case invocation, authentication failure, provisioning failure, and unexpected failure.
- [x] 5.3 Add `src/app/auth/layout.tsx`, `src/app/auth/login/page.tsx`, and the mobile-first client login form following the prototype structure (without a forgot-password link until Phase 1.6); the page resolves `?error=` with the public-code parser and redirects verified users to `/dashboard`; verify `pnpm typecheck`, `pnpm lint`, and available action/schema/helper unit tests pass.
- [x] 5.4 Update `docs/architecture.md` with the login page, form/action flow, callback error feedback, and safe `next` behavior; verify the documented paths match `src/app/auth/login/page.tsx` and the auth actions.

## 6. Integration Verification and Roadmap

- [x] 6.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, and `pnpm build`; verify all pass with no runtime-data/cache-components build errors.
- [x] 6.2 Update `docs/implementation-roadmap.md` Phase 1.5 items to match the delivered route contract, UI foundation, proxy header, guard helper, login/logout flows, and documentation updates; verify the roadmap paths and scope match the change.
- [x] 6.3 Search `src/`, `tests/`, and `docs/` for stale `/login` or `(auth)/login` references and update them to `/auth/login` and `/auth` paths; verify no stale references remain outside archived OpenSpec changes.

## Workflow follow-up

- Archive the change after review and verification are complete.
- Verify the archived capability specs and project documentation are consistent.
