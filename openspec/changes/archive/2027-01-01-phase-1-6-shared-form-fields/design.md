# Design

## Context

See `proposal.md` - Why. The current `LoginForm` is a client component that renders labels, inputs, inline field errors, a form-level alert, and the password visibility toggle inline. Shared presentation code currently lives under `src/shared/presentation/` and is framework-agnostic (`routes.ts`). The project has no component testing setup; Vitest runs in a `node` environment and only `.ts` test files are included.

## Goals / Non-Goals

**Goals:**

- Provide small, accessible, reusable form primitives for text inputs, password inputs, and form-level messages.
- Keep feature validation keys and translations inside each feature; only the password toggle labels become shared `common` copy.
- Preserve the existing login UI, accessibility attributes, validation behavior, and styling.

**Non-Goals:**

- No generic form/validation framework, form state manager, or schema-to-component binding.
- No selects, checkboxes, buttons, cards, or other primitives that the auth forms do not need yet.
- No new testing dependencies (jsdom, Testing Library) or component test suite in this phase.

## Decisions

- **Components live in `src/shared/presentation/components/`**, one primary component per file, no barrels: `text-field.tsx` (`TextField`), `password-field.tsx` (`PasswordField`), and `form-message.tsx` (`FormMessage`). This matches the `kebab-case` file / `PascalCase` component convention and keeps shared UI separate from feature presentation.
- **`TextField` is a thin wrapper over the native input.** It accepts the native input attributes (value, onChange, defaultValue, placeholder, autoComplete, inputMode, name, type, disabled, etc.) plus `id`, `label`, `error?`, and `hint?`. It derives the error element id as `${id}-error` and wires `htmlFor`, `aria-invalid`, and `aria-describedby` consistently. The caller supplies `id` explicitly so existing ids such as `login-email` stay stable. Alternative: auto-generated ids via `useId`, rejected because it makes markup less predictable and complicates tests.
- **`PasswordField` composes `TextField` with a trailing toggle button.** It owns `showPassword` state and passes `type={showPassword ? "text" : "password"}` to `TextField`, which accepts an optional trailing action rendered inside the input wrapper. `PasswordField` reads `common.showPassword` / `common.hidePassword` via `useTranslations("common")`; label, placeholder, error, and `autoComplete` remain caller props. This keeps the toggle accessible and removes the duplicated `login.showPassword` / `login.hidePassword` keys from `auth`.
- **Errors are translated by the feature before being passed down.** `TextField`, `PasswordField`, and `FormMessage` receive `string | undefined` / `string | null` text and never accept i18n keys or translation functions. Validation error keys such as `login.errors.emailRequired` stay in `auth.json`.
- **`FormMessage` renders the existing `role="alert"` banner** used by both callback errors and form errors, returning `null` when no message is provided. Field-level inline errors stay inside the field components, sharing the same error styling.
- **No component test infrastructure is added.** Existing unit tests for schemas, actions, and use cases must keep passing; the refactor is verified with `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, and manual login-page inspection.
- **Roadmap renumbering is documentation-only.** `docs/implementation-roadmap.md` currently has only Phase 1.6 (password recovery) after 1.5 and no archived change or spec references that number, so inserting shared form fields as Phase 1.6 and renaming password recovery to `phase-1-7-password-recovery` is low risk.

## Risks / Trade-offs

- [Visual or accessibility regression in the login form during refactor] → Keep the exact class names and ARIA attributes when moving markup into `TextField`, `PasswordField`, and `FormMessage`, and verify the login page manually with keyboard focus and error states.
- [Over-generalizing shared components before recovery needs are known] → Limit props to what login uses today plus the obvious recovery needs (`autoComplete`, `hint`, `error`), and extend only when building Phase 1.7.
- [Moving `showPassword` / `hidePassword` keys breaks other references] → Search for all references before deleting from `auth.json`; only `LoginForm` uses them today.
- [No automated UI tests can hide markup regressions] → Rely on typecheck/lint/unit suite plus manual verification now; add component tests later when the UI suite warrants the dependency.
