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
│   │   │   ├── recover/page.tsx
│   │   │   └── auth/callback/route.ts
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
│       │   ├── supabase/           # browser, server & middleware SSR clients
│       │   ├── observability/      # ConsoleObservability, SentryAxiomObservability
│       │   ├── feature-flags/      # EnvFeatureFlags
│       │   ├── exchange-rates/     # StaticExchangeRateProvider
│       │   ├── clock/              # SystemClock
│       │   └── i18n/               # next-intl config & messages (es.json, en.json)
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
   - Server Actions and `page.tsx` import use cases exclusively from `<feature>.container.ts`.
3. **Feature Flags Strategy:**
   - All feature slices are registered in `FeatureFlagKey` (`budgets`, `expenses`, `catalogs`, `profile`, `multi_currency_snapshot`).
   - Operational slice flags are checked at entry boundaries (`page.tsx` / Server Actions).
   - Temporary release flags (e.g., `multi_currency_snapshot`) must be removed once stabilized in production.

## Related Documentation

- [Project overview & tech stack](overview.md)
- [Coding conventions](coding-conventions.md)
- [Business rules & invariants](business-rules.md)
- [Database schema](database-schema.md)
