# Tasks

## 1. Brand token and assets

- [x] 1.1 Add the `--brand: #03ba7b` token and its `--color-brand` Tailwind v4 theme mapping in `src/app/globals.css` without changing existing semantic token values; verify the declarations are present and `pnpm lint` and `pnpm typecheck` pass.
- [x] 1.2 Remove the unresolved `clip-path="url(#a)"` references from `public/brand/spendy-mark.svg` and `src/app/icon.svg`, confirming each brand SVG is self-contained and `src/app/favicon.ico` remains absent.
- [x] 1.3 Create `src/shared/presentation/components/brand-artwork.ts` with the shared isotipo paths and view box, the wordmark path, and the logo view box/offset extracted from the supplied SVG assets; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 1.4 Add `tests/unit/shared/presentation/components/brand-assets.test.ts` covering the artwork constants and verifying every local `url(#...)` reference in `public/brand/spendy-mark.svg`, `public/brand/spendy-logo.svg`, and `src/app/icon.svg` resolves within its file; verify `pnpm test:unit` passes.

## 2. Brand components

- [x] 2.1 Create `src/shared/presentation/components/brand-mark.tsx` exporting `BrandMark` as an inline SVG isotipo with default `text-brand` styling, `aria-hidden` decorative default, forwarded SVG props, and `tailwind-merge` class overrides; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 2.2 Create `src/shared/presentation/components/brand-logo.tsx` exporting `BrandLogo` as an inline full-logo SVG with a tight view box, `text-on-surface` wordmark, `text-brand` isotipo, required accessible `label` rendered as a `role="img"` name, forwarded SVG props, and `tailwind-merge` class overrides; verify `pnpm typecheck` and `pnpm lint` pass.

## 3. Surface adoption and documentation

- [x] 3.1 Refactor `src/app/auth/login/page.tsx` to replace the inline `$` SVG and visible `brandName` span with `BrandLogo` using the translated `brandName` as its accessible label, preserving the hidden heading, subtitle, card, and form; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.2 Refactor `src/app/page.tsx` to replace the uppercase `brandName` span with `BrandLogo` using the translated `brandName` as its accessible label, preserving the welcome heading, description, and sign-in action; verify `pnpm typecheck` and `pnpm lint` pass.
- [x] 3.3 Update `docs/architecture.md` to document the brand token, `BrandLogo`/`BrandMark` components, public SVG source assets, and isotipo favicon metadata convention; verify the documented paths and exports match the implementation.

## 4. Integration verification

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify all pass.
- [x] 4.2 Run `pnpm build` and inspect the production-rendered `/auth/login` and `/` HTML to confirm the full logo renders with an accessible `Spendy` name and no duplicate brand text, and confirm document metadata links the isotipo SVG icon while `/favicon.ico` is not shipped; verify `/icon.svg` responds as an SVG asset.
- [x] 4.3 Manually verify the logo wordmark adapts to dark and simulated light semantic foreground overrides while the isotipo stays brand green, and check the favicon in a fresh browser tab; record the verification outcome honestly.
- [x] 4.4 Review the final diff to confirm only brand token/artwork/components, login/welcome adoption, cleaned SVG assets/favicon metadata, asset tests, and architecture/roadmap docs changed, with no auth action, schema, route, i18n, database, or service-worker modifications.

## Workflow follow-up

- Mark Phase 1.9 complete in `docs/implementation-roadmap.md` after verification.
- Archive the change after review and confirmation.
