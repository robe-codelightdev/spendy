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
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── recover/page.tsx
│   │   ├── auth/
│   │   │   └── callback/route.ts
│   │   ├── (protected)/
│   │   │   ├── layout.tsx          # Auth guard + PeriodProvider + Navigation
│   │   │   ├── page.tsx            # Monthly Budgets Dashboard
│   │   │   ├── expenses/
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── page.tsx
│   │   │   └── settings/
│   │   │       ├── page.tsx
│   │   │       └── catalogs/page.tsx
│   │   ├── manifest.ts
│   │   ├── sw.ts
│   │   └── layout.tsx
│   ├── proxy.ts                    # Next.js proxy: Supabase session refresh (no auth redirects)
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
│       ├── infrastructure/
│       │   ├── db/                 # Drizzle client, schema.ts, audit-columns.ts, migrations/
│       │   ├── supabase/           # Public config, browser/server clients & proxy session refresh
│       │   ├── observability/      # ConsoleObservability, SentryAxiomObservability
│       │   ├── feature-flags/      # EnvFeatureFlags
│       │   ├── exchange-rates/     # StaticExchangeRateProvider
│       │   ├── clock/              # SystemClock
│       │   └── i18n/               # next-intl request config & messages/{locale}/{namespace}.json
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
- `src/shared/infrastructure/supabase/update-session.ts`: proxy session refresh (`updateSupabaseSession`) that calls `getClaims()` and propagates refreshed cookies/headers.
- `src/proxy.ts`: Next.js proxy entry point; delegates to `updateSupabaseSession`, excludes static/internal assets, and performs no auth redirects.
- With `cacheComponents` enabled, reading cookies makes routes dynamic; do not cache session reads.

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

- `src/app/auth/callback/route.ts`: `GET /auth/callback` exchanges the Supabase PKCE authorization code through `createAuthContainer()` and `CompleteAuthCallbackUseCase`, provisioning the initial profile and redirecting to a safe internal `next` path or `/`; missing codes and failures redirect to `/login?error=<public-code>`.
- `src/features/auth/presentation/safe-redirect-path.ts`: validates internal `next` targets, rejecting absolute/protocol-relative URLs, backslashes (including encoded), control characters, repeated path slashes (including encoded), and `/auth/callback` self-references, with `/` fallback to avoid open redirects and redirect loops.
- `src/features/auth/presentation/auth-callback-error-code.ts`: defines the closed public error code set (`missing_code`, `invalid_or_expired_link`, `auth_unavailable`, `invalid_account`, `profile_setup_failed`, `unexpected_error`), maps internal callback failures to public codes, and parses query error codes with exact-match allowlisting and generic fallback for manipulated values.
- `src/shared/infrastructure/observability/default-observability.ts`: shared `Observability` instance (`ConsoleObservability`) injected into the auth container for callback/login use cases and used by the callback route for route-level failures. Entries record structured internal error details (`errorCode`, `errorName`, `errorMessage`, reasons, sanitized provider error codes) without authorization codes, tokens, or raw query text.
- `CompleteAuthCallbackUseCase` and `LoginWithPasswordUseCase`: after a successful gateway authentication step, failures in identity validation or initial profile provisioning trigger best-effort `AuthGateway.signOutCurrentSession()` cleanup (which signs out only the current session with Supabase `scope: "local"`) to avoid dangling sessions, preserve the original error, and log cleanup failures separately through `Observability`.

## Related Documentation

- [Project overview & tech stack](overview.md)
- [Coding conventions](coding-conventions.md)
- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
