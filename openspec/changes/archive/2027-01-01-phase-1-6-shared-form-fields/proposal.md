# Proposal

## Why

The login form currently hand-rolls text input, password visibility toggle, and error message markup. Phase 1.7 (password recovery) adds recovery and reset-password forms that need the same patterns, so extracting accessible shared form primitives now avoids duplicating the markup and accessibility wiring across three forms.

## What Changes

- Add shared presentational form components under `src/shared/presentation/components/`: a text field, a password field with show/hide toggle, and a form/field error message component.
- Keep shared components presentational and translation-agnostic: labels, placeholders, and already-translated error messages are passed as props, while feature-specific validation keys stay in each feature's i18n namespace.
- Move the reusable show/hide password labels to the `common` i18n namespace (`es` and `en`) and update the password field to consume them.
- Refactor `LoginForm` to compose the shared components with no change to login behavior, validation, or redirects.
- Renumber the implementation roadmap: the new shared form fields work becomes Phase 1.6, and the password recovery flow moves from Phase 1.6 to Phase 1.7 (including its suggested change name).
- Document the shared form components in the architecture guide.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a presentational refactor with no externally observable behavior change; the change declares `skip_specs: true`.

## Impact

- Affected code: `src/shared/presentation/components/`, `src/features/auth/presentation/login-form.tsx`, `src/shared/infrastructure/i18n/messages/{es,en}/common.json`, and `src/shared/infrastructure/i18n/messages/{es,en}/auth.json`.
- Affected documentation: `docs/implementation-roadmap.md` (phase renumbering) and `docs/architecture.md` (shared presentation components).
- No changes to routes, Server Actions, Zod schemas, use cases, auth gateway, database, or PWA/service-worker behavior.
- No new dependencies.
