# Tasks

## 1. Shared i18n labels

- [x] 1.1 Add `showPassword` and `hidePassword` messages to the `common` namespace in both `src/shared/infrastructure/i18n/messages/es/common.json` and `src/shared/infrastructure/i18n/messages/en/common.json`, matching the existing login translations; verify both files parse as valid JSON and contain the same keys.
- [x] 1.2 Remove `login.showPassword` and `login.hidePassword` from `es/auth.json` and `en/auth.json` after confirming no remaining references; verify with a repository search that only the new `common` keys remain.

## 2. Shared form components

- [x] 2.1 Create `src/shared/presentation/components/form-message.tsx` exporting `FormMessage` that renders the existing `role="alert"` banner styling when given a message and `null` otherwise; verify typecheck passes.
- [x] 2.2 Create `src/shared/presentation/components/text-field.tsx` exporting `TextField` with label, native input props, optional inline error and hint, `htmlFor` wiring, and `aria-invalid` / `aria-describedby` tied to `${id}-error`; verify typecheck and lint pass.
- [x] 2.3 Create `src/shared/presentation/components/password-field.tsx` exporting `PasswordField` that composes `TextField` with the show/hide toggle, `aria-pressed`, and `aria-label` from the `common` namespace; verify typecheck and lint pass.

## 3. Login form refactor

- [x] 3.1 Refactor `src/features/auth/presentation/login-form.tsx` to use `TextField`, `PasswordField`, and `FormMessage` for callback errors and form errors while keeping `auth` error translations, validation behavior, controlled email value, and existing element ids; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.2 Confirm no auth behavior changed by running `pnpm test:unit` and checking the existing login schema/action tests still pass.

## 4. Documentation and roadmap

- [x] 4.1 Document the shared presentation form components in `docs/architecture.md` under `src/shared/presentation/`; verify the directory tree and description match the created files.
- [x] 4.2 Update `docs/implementation-roadmap.md` to insert Phase 1.6 shared form fields and renumber the password recovery flow to Phase 1.7 with suggested change `phase-1-7-password-recovery`; verify no stale Phase 1.6 recovery references remain.

## 5. Integration verification

- [x] 5.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` and confirm all pass.
- [x] 5.2 Manually verify `/auth/login` renders the same layout, shows inline field errors and the form/callback alert correctly, and the password toggle switches visibility with accessible labels in both locales.

## Workflow follow-up

- Archive the change after review and confirm the roadmap reflects the archived phase.
