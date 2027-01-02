# Architecture: Clean Architecture + Feature Slices

## Directory Structure

```text
spendy/
├── .github/workflows/ci.yml        # Lint, typecheck & Vitest unit tests
├── openspec/                       # OpenSpec specs, changes & project.md
├── public/
│   ├── brand/                      # Source/export brand SVGs (logo, isotipo)
│   └── icons/                      # PWA icons (192x192, 512x512, maskable)
├── src/
│   ├── app/                        # THIN ROUTING LAYER (delegates to features)
│   │   ├── auth/
│   │   │   ├── layout.tsx          # Centered mobile-first auth shell
│   │   │   ├── login/page.tsx      # /auth/login
│   │   │   ├── recover/page.tsx    # /auth/recover
│   │   │   ├── reset-password/page.tsx # /auth/reset-password
│   │   │   └── callback/route.ts   # /auth/callback route handler
│   │   ├── (protected)/
│   │   │   ├── layout.tsx          # Server-verified auth guard + minimal shell
│   │   │   ├── dashboard/page.tsx  # /dashboard placeholder + logout control
│   │   │   └── ...                 # Future protected routes inherit guard/shell
│   │   ├── layout.tsx              # Root html/body, Plus Jakarta Sans, i18n provider
│   │   ├── page.tsx                # / public welcome (verified visitors -> /dashboard)
│   │   ├── globals.css             # Semantic design tokens, brand token & radii
│   │   ├── icon.svg                # Isotipo SVG favicon (App Router icon convention)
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
│       │   └── components/         # Shared UI/form/brand components (Button, Card, TextLink, BrandLogo, BrandMark, TextField, PasswordField, FormMessage)
│       ├── infrastructure/
│       │   ├── app-url.ts          # Validated APP_URL origin helper for absolute links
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

- `src/shared/presentation/routes.ts`: canonical callable internal route builders (`routes.home()`, `routes.auth.login({ error?, next? })`, `routes.auth.recover()`, `routes.auth.resetPassword()`, `routes.auth.callback({ code?, next? })`, `routes.dashboard()`) returning relative paths with encoded query parameters and empty-value omission; `encodeRouteSegment` provides percent-encoding for future dynamic segments. Route folders remain literal under `src/app/`.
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

## Password Recovery Flow (Phase 1.7)

- `src/shared/infrastructure/app-url.ts`: exports `getAppOrigin()`, which requires a non-blank `APP_URL` environment variable, accepts only absolute `http(s)` URLs with no credentials, path, query, or hash, and returns the normalized origin. `APP_URL` must be documented in deployment/local environments and the Supabase Auth Redirect URLs allowlist must allow `<APP_URL>/auth/callback` including the `next` query parameter.
- `src/features/auth/presentation/password-recovery-redirect.ts`: exports `buildPasswordRecoveryRedirectUrl(appOrigin)`, composing the validated origin with `routes.auth.callback({ next: routes.auth.resetPassword() })` to produce the absolute recovery redirect URL.
- `src/app/auth/recover/page.tsx` and `src/features/auth/presentation/recover-form.tsx`: public `/auth/recover` route (`instant = false`) that redirects verified visitors via `redirectAuthenticatedVisitor`, renders the prototype-aligned recovery card with the shared `TextField`/`FormMessage` components, and shows a neutral `role="status"` confirmation that does not reveal account existence plus a link back to `/auth/login`. The login page includes the localized link to this route.
- `src/features/auth/presentation/recover.schema.ts`: Zod schema trimming and validating a required email with maximum length 254 and stable message keys (`emailRequired`, `invalidEmail`).
- `src/features/auth/presentation/auth.actions.ts`: `requestPasswordResetAction` validates input, builds the redirect URL from `getAppOrigin()`, invokes `createAuthContainer().requestPasswordResetUseCase.execute({ email, redirectTo })`, returns a neutral success state or a safe generic failure, and never logs emails or recovery links.
- `src/app/auth/reset-password/page.tsx` and `src/features/auth/presentation/reset-password-form.tsx`: `/auth/reset-password` route (`instant = false`) verifies the session with `getOptionalAuthenticatedUser()` without redirecting authenticated recovery sessions; without a verified session it shows an invalid/expired-link state with a CTA to `/auth/recover`, while a verified session gets the new-password form using `PasswordField` with `autoComplete="new-password"` and an expired-link CTA on action failure.
- `src/features/auth/presentation/reset-password.schema.ts`: Zod schema requiring `newPassword` and `confirmPassword`, both bounded to 256 characters, without trimming, and requiring an exact match; password strength remains enforced by Supabase.
- `src/features/auth/presentation/auth.actions.ts`: `resetPasswordAction` re-verifies the session with `getOptionalAuthenticatedUser()` and fails closed with `expiredLink` when absent, calls `updatePasswordUseCase.execute({ password })`, maps `WeakPasswordError` to `weakPassword`, `SamePasswordError` to `samePassword`, `ReauthenticationRequiredError` to `reauthenticationRequired` after clearing the current session locally with `LogoutCurrentSessionUseCase`, other `AuthenticationFailedError` cases to `expiredLink`, and gateway/unexpected failures to `generic`, keeps the recovery session on success, and redirects to `/dashboard` without logging passwords. `UpdatePasswordUseCase` revokes other sessions with `signOut({ scope: "others" })` after a successful password update and logs revocation failures without failing the update.
- `src/shared/infrastructure/i18n/messages/{es,en}/auth.json`: adds `login.forgotPassword`, `recover`, and `resetPassword` groups and generalizes callback link-failure copy so it applies to both sign-in and recovery links.

## Shared UI Primitives (Phase 1.8)

- `src/shared/presentation/components/button-variants.ts`: exports `ButtonVariant` (`primary`, `secondary`, `active`), `ButtonSize` (`sm`, `md`), and `buttonClassName`, which composes base button styles with a preset, size, optional full-width layout, and caller classes merged last through `tailwind-merge` so conflicting Tailwind utilities are overridden deterministically.
- `src/shared/presentation/components/button.tsx`: exports `Button`, a presentational component with no `"use client"` directive that renders a native `<button>` by default (`type="button"` unless overridden) or a Next.js `Link` when `href` is supplied, forwarding native attributes and applying `buttonClassName`. Presets are `primary` (solid primary action), `secondary` (outlined surface action), and `active` (tinted selected-state styling; callers set `aria-current`/`aria-pressed` semantics).
- `src/shared/presentation/components/card.tsx`: exports `Card`, which renders the standard surface-container card frame (`rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8`) as a `div` by default or a `section`/`article` via `as`, forwarding native attributes and merging caller overrides with `tailwind-merge`.
- `src/shared/presentation/components/text-link.tsx`: exports `TextLink`, wrapping Next.js `Link` with shared inline-flex/focus styles and `primary` or `muted` tones, forwarding anchor and accessibility attributes and merging caller overrides with `tailwind-merge`.
- Shared UI primitives are presentational and translation-agnostic: content, labels, icons, and accessible names are caller-provided. `TextField`, `PasswordField`, and `FormMessage` remain unchanged.
- `src/features/auth/presentation/auth-card.tsx`: `AuthCard` composes `Card as="section"` with `w-full max-w-md` and a caller-provided translated `aria-label`; login, recover, and both reset-password states compose it as their card surface.
- `src/features/auth/presentation/auth-header.tsx`: `AuthHeader` composes the icon circle (`primary` or `error` tone, icon wrapper hidden from assistive technology), semantic `h1` title, and optional description; recover and reset-password compose it, while login keeps its centered brand header. Auth forms and pages use `Button` for primary/secondary actions and button-styled links, and `TextLink` for inline links; logout uses the secondary preset with explicit `sm:w-auto` and danger hover overrides.

## Brand Identity (Phase 1.9)

- `src/app/globals.css`: defines `--brand: #03ba7b` and maps `--color-brand: var(--brand)` for Tailwind utilities such as `text-brand`. The brand green is independent of `--primary` and uses the same default in light and dark themes unless a future theme overrides `--brand` for contrast.
- `src/shared/presentation/components/brand-artwork.ts`: shared SVG path data, view boxes, and isotipo placement offset extracted from the supplied Spendy logo and isotipo SVGs.
- `src/shared/presentation/components/brand-logo.tsx`: `BrandLogo` renders the full inline SVG logo with a tight view box, the isotipo using `text-brand`, and the wordmark using `text-on-surface` via `currentColor`, so it adapts to semantic theme changes. It requires a caller-provided `label` exposed as the `role="img"` accessible name, forwards SVG props, merges caller classes through `tailwind-merge`, and has no `"use client"` directive.
- `src/shared/presentation/components/brand-mark.tsx`: `BrandMark` renders the decorative inline `$` isotipo with default `text-brand` styling, `aria-hidden="true"` default, forwarded SVG props, and `tailwind-merge` class overrides.
- `src/app/auth/login/page.tsx` and `src/app/page.tsx` compose `BrandLogo` with the translated `common.brandName` label in place of the previous login inline mark/visible brand text and welcome brand-name label.
- `src/app/icon.svg` is the isotipo SVG served as the browser favicon through the Next.js App Router icon convention; the default `src/app/favicon.ico` is not present. `public/brand/spendy-logo.svg` and `public/brand/spendy-mark.svg` remain self-contained static source/export assets (no unresolved local SVG references), while theme-aware UI renders the inline brand components. `tests/unit/shared/presentation/components/brand-assets.test.ts` guards artwork constants and unresolved SVG references.

## Profile Core (Phase 2.1)

- `src/features/profile/domain/profile.entity.ts`: immutable `Profile` entity with `Profile.create()`/`profile.update()` returning typed `Result` values. It validates UUID `id`/`baseCurrencyId`, trimmed email up to 254 characters, trimmed `fullName` up to 120 with blank normalized to `null`, normalized `avatarUrl` up to 2048 requiring an `http(s)` URL, `light`/`dark` theme, `es`/`en` locale, and timezone through `Timezone`. Updates accept only `fullName`, `theme`, `locale`, and `timezone`; `id`, `email`, `baseCurrencyId`, and `avatarUrl` are read-only and rejected at runtime with `ImmutableProfileFieldError`.
- `src/features/profile/domain/timezone.vo.ts`: `Timezone` value object validating trimmed geographic IANA zones up to 64 characters against `Intl.supportedValuesOf("timeZone")` and rejecting `UTC`, `Etc/*`, `GMT`, and fixed-offset values.
- `src/features/profile/domain/`: concrete profile errors `InvalidProfileError` (`INVALID_PROFILE`), `InvalidProfileThemeError` (`INVALID_PROFILE_THEME`), `InvalidProfileLocaleError` (`INVALID_PROFILE_LOCALE`), `InvalidProfileTimezoneError` (`INVALID_PROFILE_TIMEZONE`), `ImmutableProfileFieldError` (`IMMUTABLE_PROFILE_FIELD`), `ProfileNotFoundError` (`PROFILE_NOT_FOUND`), and `ProfilePersistenceError` (`PROFILE_PERSISTENCE_FAILED`).
- `src/features/profile/application/`: `ProfileRepository` port (`findById`, `update`), plain profile DTOs (`GetProfile`, `UpdateProfile` inputs/outputs without audit timestamps), and use cases `GetProfileUseCase`/`UpdateProfileUseCase`. Both accept a server-verified `userId` input (auth resolution stays in Phase 2.3 presentation), reject immutable update keys before repository access, persist only editable changes, treat missing or soft-deleted profiles as not found, and log domain/not-found rejections via `Observability` with `feature: "profile"`, operation, `userId`, and error metadata without field values.
- `src/features/profile/infrastructure/drizzle-profile.repository.ts`: `DrizzleProfileRepository` over constructor-injected `Database` and `Observability`; every select/update filters `id = userId AND deleted_at IS NULL`, updates only editable columns plus `updated_at = now()` and `updated_by` audit actor, maps rows through `Profile.create`, and catches database failures to log sanitized driver details and return `ProfilePersistenceError`.
- `src/features/profile/infrastructure/profile.container.ts`: synchronous `createProfileContainer()` constructs one `DrizzleProfileRepository` with the shared `db` and `observability` and exposes `getProfileUseCase` and `updateProfileUseCase`.

## Related Documentation

- [Project overview & tech stack](overview.md)
- [Coding conventions](coding-conventions.md)
- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
