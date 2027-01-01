# Architecture: Clean Architecture + Feature Slices

## Directory Structure

```text
spendy/
├── .github/workflows/ci.yml        # Lint, typecheck & Vitest unit tests
├── openspec/                       # OpenSpec specs, changes & project.md
├── public/
│   └── icons/                      # PWA icons (192x192, 512x512, maskable)
├── src/
│   ├── app/                        # THIN ROUTING LAYER (delegates to features)
│   │   ├── auth/
│   │   │   ├── layout.tsx          # Centered mobile-first auth shell
│   │   │   ├── login/page.tsx      # /auth/login
│   │   │   └── callback/route.ts   # /auth/callback route handler
│   │   ├── (protected)/
│   │   │   ├── layout.tsx          # Server-verified auth guard + minimal shell
│   │   │   ├── dashboard/page.tsx  # /dashboard placeholder + logout control
│   │   │   └── ...                 # Future protected routes inherit guard/shell
│   │   ├── layout.tsx              # Root html/body, Plus Jakarta Sans, i18n provider
│   │   ├── page.tsx                # / public welcome (verified visitors -> /dashboard)
│   │   ├── globals.css             # Semantic design tokens & radii
│   │   ├── manifest.ts             # (planned Phase 7)
│   │   └── sw.ts                   # (planned Phase 7)
│   ├── proxy.ts                    # Next.js proxy: session refresh + x-pathname metadata (no auth redirects)
│   │
│   ├── features/                   # VERTICAL FEATURE SLICES
│   │   ├── auth/
│   │   ├── budgets/
│   │   ├── expenses/
│   │   ├── catalogs/
│   │   └── profile/
│   │       ├── domain/             # Pure TS entities, value objects, domain errors
│   │       ├── application/
│   │       │   ├── ports/          # Output ports (repositories, gateways)
│   │       │   ├── use-cases/      # Application business logic
│   │       │   └── dtos/           # Input/Output DTOs
│   │       ├── infrastructure/     # Concrete adapters + <feature>.container.ts
│   │       └── presentation/       # Server Actions, Zod schemas, React components
│   │
│   └── shared/                     # CROSS-CUTTING KERNEL
│       ├── domain/                 # Result<T, E>, DomainError, Money, YearMonth
│       ├── application/
│       │   └── ports/              # Observability, FeatureFlags, ExchangeRateProvider, Clock
│       ├── presentation/
│       │   ├── routes.ts           # Callable internal route builders
│       │   └── components/         # Shared form primitives (TextField, PasswordField, FormMessage)
│       ├── infrastructure/
│       │   ├── request-pathname.ts # Internal x-pathname header contract
│       │   ├── db/                 # Drizzle client, schema.ts, audit-columns.ts, migrations/
│       │   ├── supabase/           # Public config, browser/server clients & proxy session refresh
│       │   ├── observability/      # ConsoleObservability, SentryAxiomObservability
│       │   ├── feature-flags/      # EnvFeatureFlags
│       │   ├── exchange-rates/     # StaticExchangeRateProvider
│       │   ├── clock/              # SystemClock
│       │   └── i18n/               # next-intl request config & messages/{locale}/{namespace}.json (common, auth)
│
├── tests/
│   ├── unit/                       # Exact mirror of src/ (*.test.ts via Vitest)
│   └── e2e/                        # Critical mobile user flows (*.e2e.ts via Playwright)
├── drizzle.config.ts
├── next.config.ts
├── vitest.config.ts
└── package.json
```

## Dependency & Wiring Rules

1. **Strict Unidirectional Dependencies:**
   - `domain/` MUST have **zero external imports** (no Next.js, no Drizzle, no Supabase, no React).
   - `application/` depends ONLY on `domain/` and `shared/domain/` + `shared/application/ports/`.
   - `infrastructure/` implements interfaces defined in `application/ports/`.
   - `presentation/` and `src/app/` NEVER instantiate repositories or use cases directly with `new`.
2. **Manual Dependency Injection (Composition Root):**
   - Each feature exposes a `<feature>.container.ts` in `infrastructure/` that wires concrete repositories, shared ports (`observability`, `featureFlags`), and use cases.
   - When a container depends on request-scoped async resources such as server cookies, export an async per-request factory named `create<Feature>Container()` instead of a module-level singleton; callers await it once per request.
   - Server Actions and `page.tsx` import use cases exclusively from `<feature>.container.ts`.
3. **Feature Flags Strategy:**
   - All feature slices are registered in `FeatureFlagKey` (`budgets`, `expenses`, `catalogs`, `profile`, `multi_currency_snapshot`).
   - Operational slice flags are checked at entry boundaries (`page.tsx` / Server Actions).
   - Temporary release flags (e.g., `multi_currency_snapshot`) must be removed once stabilized in production.

## Supabase SSR

- `src/shared/infrastructure/supabase/config.ts`: validates public env (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
- `src/shared/infrastructure/supabase/browser-client.ts`: browser client factory (`createSupabaseBrowserClient`).
- `src/shared/infrastructure/supabase/server-client.ts`: request-scoped server client factory (`createSupabaseServerClient`) using async `cookies()`; read-only cookie writes are tolerated in Server Components.
- `src/shared/infrastructure/request-pathname.ts`: exports `REQUEST_PATHNAME_HEADER` (`x-pathname`) and `buildRequestPathname`, the internal request metadata contract shared by the proxy and server guards.
- `src/shared/infrastructure/supabase/update-session.ts`: proxy session refresh (`updateSupabaseSession`) that calls `getClaims()`, propagates refreshed cookies/headers, and forwards the internal `x-pathname` request header (`pathname + search`, overwriting any client-supplied value) on every `NextResponse.next(...)` path.
- `src/proxy.ts`: Next.js proxy entry point; delegates to `updateSupabaseSession` with the request pathname metadata, excludes static/internal assets, and performs no auth decisions or redirects.
- With `cacheComponents` enabled, reading cookies or headers makes routes dynamic and guards block on request data; guards use `export const instant = false` on affected segments (public `/`, `/auth/login`, protected layout/dashboard) and must not cache session reads.

## Auth Feature Core (Phase 1.1)

- `src/features/auth/domain/`: `AuthUser` and concrete auth domain errors (`InvalidAuthUserError`, `AuthenticationFailedError`, `AuthGatewayError`, `ProfileProvisioningError`).
- `src/features/auth/application/ports/`: `AuthGateway` and `ProfileProvisioner` output ports.
- `src/features/auth/application/dtos/`: auth use-case input/output DTOs.
- `src/features/auth/application/use-cases/`: login, password reset request, password update, logout, auth callback completion, and authenticated-user lookup.
- `domain/` has no external imports; `application/` depends only on auth domain and shared domain/application contracts. Supabase/Next.js adapters and route wiring land in later Phase 1 units.

## Auth Infrastructure (Phase 1.2)

- `src/features/auth/domain/`: adds `WeakPasswordError` (`weak-password.error.ts`, code `WEAK_PASSWORD`) and `SamePasswordError` (`same-password.error.ts`, code `SAME_PASSWORD`) extending `AuthenticationFailedError`.
- `src/features/auth/infrastructure/supabase-auth-gateway.ts`: `SupabaseAuthGateway` implements `AuthGateway` over the request-scoped Supabase server client injected through its constructor; maps provider outcomes to typed `Result` errors and maps a missing session in `getUser()` to a successful `null`.
- `src/features/auth/infrastructure/auth.container.ts`: exports async per-request `createAuthContainer()` that creates a fresh Supabase server client, builds one `SupabaseAuthGateway`, and wires the gateway-backed auth use cases; Phase 1.3 extends it with profile provisioning and login/callback wiring.

## Auth Profile Provisioning (Phase 1.3)

- `src/features/auth/domain/`: adds `BaseCurrencyUnavailableError` (`base-currency-unavailable.error.ts`, code `BASE_CURRENCY_UNAVAILABLE`) extending `ProfileProvisioningError`, widening `ProfileProvisioningError.code` to `string`.
- `src/shared/infrastructure/db/client.ts`: exports the `Database` type (`typeof db`) so infrastructure adapters can receive the Drizzle client through constructor injection without runtime imports of the eager client module.
- `src/features/auth/infrastructure/drizzle-profile-provisioner.ts`: `DrizzleProfileProvisioner` implements `ProfileProvisioner` over an injected `Database`; it short-circuits when the profile exists, resolves the active `UYU` currency, inserts the initial profile with explicit defaults and audit actors using `ON CONFLICT (id) DO NOTHING`, and maps missing `UYU` to `BaseCurrencyUnavailableError` and other database failures to `ProfileProvisioningError`.
- `src/features/auth/infrastructure/auth.container.ts`: `createAuthContainer()` constructs `DrizzleProfileProvisioner` with the shared `db` client and wires all six auth use cases: `GetAuthenticatedUserUseCase`, `LogoutUseCase`, `RequestPasswordResetUseCase`, `UpdatePasswordUseCase`, `LoginWithPasswordUseCase`, and `CompleteAuthCallbackUseCase`.

## Auth Callback Route (Phase 1.4)

- `src/app/auth/callback/route.ts`: `GET /auth/callback` exchanges the Supabase PKCE authorization code through `createAuthContainer()` and `CompleteAuthCallbackUseCase`, provisioning the initial profile and redirecting to a safe internal `next` path or `/dashboard`; missing codes and failures redirect to `/auth/login?error=<public-code>` via the shared route builder.
- `src/features/auth/presentation/safe-redirect-path.ts`: validates internal `next`/pathname metadata, rejecting absolute/protocol-relative URLs, backslashes (including encoded), control characters, repeated path slashes (including encoded), and `/auth/callback` self-references. `resolveSafeInternalPath` returns `null` when invalid; `resolveSafeRedirectPath` falls back to `/dashboard` (or a caller-provided fallback) to avoid open redirects and redirect loops.
- `src/features/auth/presentation/auth-callback-error-code.ts`: defines the closed public error code set (`missing_code`, `invalid_or_expired_link`, `auth_unavailable`, `invalid_account`, `profile_setup_failed`, `unexpected_error`), maps internal callback failures to public codes, and parses query error codes with exact-match allowlisting and generic fallback for manipulated values.
- `src/shared/infrastructure/observability/default-observability.ts`: shared `Observability` instance (`ConsoleObservability`) injected into the auth container for callback/login use cases and used by the callback route for route-level failures. Entries record structured internal error details (`errorCode`, `errorName`, `errorMessage`, reasons, sanitized provider error codes) without authorization codes, tokens, or raw query text.
- `CompleteAuthCallbackUseCase` and `LoginWithPasswordUseCase`: after a successful gateway authentication step, failures in identity validation or initial profile provisioning trigger best-effort `AuthGateway.signOutCurrentSession()` cleanup (which signs out only the current session with Supabase `scope: "local"`) to avoid dangling sessions, preserve the original error, and log cleanup failures separately through `Observability`.

## Route Contract & Auth UI (Phase 1.5)

- `src/shared/presentation/routes.ts`: canonical callable internal route builders (`routes.home()`, `routes.auth.login({ error?, next? })`, `routes.auth.callback({ code?, next? })`, `routes.dashboard()`) returning relative paths with encoded query parameters and empty-value omission; `encodeRouteSegment` provides percent-encoding for future dynamic segments. Route folders remain literal under `src/app/`.
- `src/app/layout.tsx` and `src/app/globals.css`: root layout with Plus Jakarta Sans (`next/font/google`), Spendy metadata, `NextIntlClientProvider` with messages, and semantic dark tokens/radii derived from the prototype palette (`surface`, `surface-container`, `on-surface`, `primary`, `outline-variant`, `error`, etc.). `src/app/auth/layout.tsx` provides the centered mobile-first auth shell (route handlers such as `/auth/callback` are not wrapped by it).
- `src/shared/infrastructure/i18n/messages/{es,en}/auth.json`: `auth` namespace covering login labels/validation/errors, callback error codes plus generic fallback, dashboard placeholder, and logout copy. `common.json` holds shared brand/welcome copy plus shared `showPassword`/`hidePassword` toggle labels.
- `src/features/auth/presentation/login.schema.ts`: Zod schema trimming and bounding email and requiring a non-empty bounded password; validation issues return stable message keys for localized form feedback.
- `src/features/auth/presentation/auth.actions.ts`: Server Actions (`loginAction`, `logoutAction`). Login validates with Zod, calls `createAuthContainer().loginWithPasswordUseCase`, maps failures to safe codes (`invalidCredentials`, `accountSetupFailed`, `generic`), and redirects to the safe `next` target or `/dashboard` on success; credentials and internal errors are never logged. Logout calls `logoutUseCase`, redirects to `/auth/login` on success, and returns a safe error state on failure.
- `src/features/auth/presentation/login-form.tsx` and `logout-form.tsx`: mobile-first client forms using `useActionState`, localized `auth` messages, accessible field errors, password visibility toggle, and safe failure feedback.
- `src/app/auth/login/page.tsx`: public login route `/auth/login`; redirects verified visitors via `redirectAuthenticatedVisitor`, resolves `?error=` with `parseAuthCallbackErrorCode` (generic fallback, never echoing raw values), validates `next` with `resolveSafeInternalPath`, and renders the login form with `instant = false`.
- `src/features/auth/presentation/require-authenticated-user.ts`: reusable server helper backed by `createAuthContainer().getAuthenticatedUserUseCase`. `getOptionalAuthenticatedUser` is memoized per render with React `cache()` and returns `null` on missing session, errors, or thrown lookups. `requireAuthenticatedUser` fails closed: it redirects unauthenticated/failed lookups to `/auth/login` with a validated `next` path. Future pages, Server Actions, and data consumers must use this helper or the verified user id in addition to RLS.
- `src/features/auth/presentation/redirect-authenticated-visitor.ts`: redirects verified users to `/dashboard` on public entry routes (`/` and `/auth/login`) and fails open to public content on missing session or lookup error.
- `src/app/(protected)/layout.tsx`: centralized route guard reading `x-pathname` from `headers()`, calling `requireAuthenticatedUser`, and rendering a minimal protected shell with `instant = false`. `src/app/(protected)/dashboard/page.tsx` renders the localized dashboard placeholder and logout control at `/dashboard`; new protected pages added under `(protected)` inherit the guard and shell.
- `src/app/page.tsx`: public welcome page at `/`; verified authenticated visitors redirect to `/dashboard`, while unauthenticated or lookup-error requests render the public content (`instant = false`).

## Shared Presentation Components (Phase 1.6)

- `src/shared/presentation/components/text-field.tsx`: `TextField` wraps a labeled native input, accepts native input props plus optional `error` and `hint` text, and derives the error element id as `${id}-error` to wire `htmlFor`, `aria-invalid`, and `aria-describedby` consistently.
- `src/shared/presentation/components/password-field.tsx`: `PasswordField` composes `TextField` with a show/hide visibility toggle (`aria-pressed`) and reads its accessible `aria-label` from the `common` namespace (`showPassword`/`hidePassword`); the rest of its copy remains caller-provided.
- `src/shared/presentation/components/form-message.tsx`: `FormMessage` renders the shared `role="alert"` form/callback error banner or `null` when no message is provided.
- Shared form components are presentational and translation-agnostic for feature copy: labels, placeholders, and already-translated error messages are passed as props, while feature validation keys stay in each feature's i18n namespace.

## Related Documentation

- [Project overview & tech stack](overview.md)
- [Coding conventions](coding-conventions.md)
- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
