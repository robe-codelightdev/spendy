# Design

## Context

See `proposal.md` for motivation and `specs/brand-identity/spec.md` for the behavioral contract.

Current constraints discovered while inspecting the assets and app:

- `src/app/globals.css` defines the current semantic palette in `:root` and maps it through Tailwind v4's `@theme inline` block. Only the dark palette exists today; light-theme tokens and profile-driven theme application arrive in Phase 2.5. Tailwind color utilities such as `text-primary` come from that theme mapping.
- `public/brand/spendy-logo.svg` has a fixed dark navy wordmark (`#0d192f`) and two fixed green isotipo paths (`#03ba7b`). Its `viewBox` is `0 0 1728 576`, while the artwork bounds are roughly `x=260..1468`, `y=118..455`. The green paths are the isotipo artwork translated by about `(203, 113)`.
- `public/brand/spendy-mark.svg` and `src/app/icon.svg` are the same `315x315` green isotipo, but both have `clip-path="url(#a)"` with no `clipPath id="a"` defined.
- `src/app/favicon.ico` has already been removed, and `src/app/icon.svg` is in the App Router icon convention location.
- `src/app/auth/login/page.tsx` renders a hand-written inline `$` SVG plus a visible `brandName` span; `src/app/page.tsx` renders only the uppercase `brandName` span.
- The unit test environment is Node-only and includes `tests/unit/**/*.test.ts`; there is no DOM or React rendering setup, so tests should target pure data and asset integrity rather than rendered JSX.

## Goals / Non-Goals

**Goals:**

- Render the supplied logo and isotipo from shared inline SVG components so the wordmark follows semantic theme foregrounds and the isotipo can follow a themeable brand token.
- Keep the brand green independent from the primary UI action color.
- Use the full logo on login and welcome while preserving accessible names and all existing page behavior/copy.
- Ship a valid, self-contained isotipo SVG as the application favicon with a regression guard against unresolved SVG references.
- Stay consistent with the Phase 1.8 shared-component conventions: presentational, translation-agnostic, `tailwind-merge` overrides, and one primary component per file.

**Non-Goals:**

- Implementing the light theme palette or profile theme switching (Phase 2.5).
- PWA manifest icons or installable icon sizes (Phase 7).
- Social preview / Open Graph images or email variants.
- Changing the primary UI token, auth copy, forms, routes, or Server Actions.
- Serving theme-adaptive static SVGs through `<img>`/`<Image>` (inline components are the UI mechanism).

## Decisions

### Inline SVG components with one shared artwork module

Create `src/shared/presentation/components/brand-artwork.ts` as the single source for the SVG path data and view boxes extracted from the supplied assets, then create `brand-mark.tsx` (`BrandMark`) and `brand-logo.tsx` (`BrandLogo`) alongside it.

- `BrandMark` renders the `315x315` isotipo using the shared mark paths, `fill="currentColor"`, `text-brand`, and `aria-hidden="true"` by default. It accepts standard SVG props and a `className` merged with `tailwind-merge`; default sizing is `h-8 w-auto`.
- `BrandLogo` renders one inline `svg` with a tight `viewBox` around the supplied logo artwork bounds (roughly `x=259 y=117 width=1210 height=340`), the mark paths placed with the same `(203, 113)` translation, and the wordmark path. The outer SVG uses `text-on-surface` for the wordmark's `currentColor` and a `text-brand` group for the isotipo, with default sizing `h-8 w-auto` and `tailwind-merge` so callers can override sizing/spacing.
- `BrandLogo` requires a `label: string` prop and renders `role="img"` with `aria-label={label}`. It does not look up translations; callers pass the existing `brandName` message. No inner text or duplicate accessible label is added.
- Neither component has `"use client"`, so both work from Server and Client Components.

Alternatives considered:

- **Use `public/brand/*.svg` via `<img>` or `<Image>`:** rejected because external SVG documents do not inherit `currentColor` or page CSS custom properties, leaving the wordmark invisible on dark surfaces.
- **Ship separate light/dark SVG files switched by `prefers-color-scheme`:** rejected because Spendy theme will be profile-driven and applied to the document later (Phase 2.5), not solely derived from the OS preference.
- **Keep the old hand-written stroke `$` + `Spendy` text:** rejected because it is not the supplied brand artwork and duplicates the wordmark already contained in the full logo.

### Dedicated brand token instead of reusing `--primary`

Add `--brand: #03ba7b` in `:root` and `--color-brand: var(--brand)` in the `@theme inline` block, enabling `text-brand`. Keep `--primary` and all other semantic tokens unchanged.

The brand green stays `#03ba7b` in both themes by default. If the future light theme needs a darker green for contrast, it can override `--brand` in its theme scope without editing SVG paths or component code. The current logo green (`#03ba7b`) differs from `--primary` (`#10b981`), so tying the isotipo to `--primary` would make brand appearance drift whenever UI action colors are tuned.

### Replace brand presentation on login and welcome

- Login: replace the inline `<svg>` + `brandName` `<span>` row with `<BrandLogo label={commonTranslations("brandName")} />`. Keep the existing centered header, hidden `h1`, subtitle, card, and form unchanged. `commonTranslations` remains needed for the accessible label.
- Welcome: replace the uppercase `brandName` span with `<BrandLogo label={t("brandName")} />` inside the existing centered stack. Keep the heading, description, and sign-in button unchanged.

The full logo already includes the green mark plus the wordmark glyphs, so no adjacent visible `Spendy` text is rendered. The accessible name remains “Spendy” from `common.brandName`.

### Favicon and static asset cleanup

- Remove the unresolved `clip-path="url(#a)"` attribute from `<g>` in `src/app/icon.svg` and `public/brand/spendy-mark.svg`; keep the fixed `#03ba7b` fill there because static favicon assets cannot rely on page CSS tokens.
- Keep `src/app/favicon.ico` absent and rely on Next.js App Router auto-detection of `src/app/icon.svg`; do not add a manual `metadata.icons` override unless verification shows the convention is not emitted.
- Leave `public/brand/spendy-logo.svg` as the static source/export asset with its original fixed fills. Theme-aware UI renders `BrandLogo` from shared artwork constants, not from the public file. Document that the public files are source/export assets.

### Unit test strategy

Add `tests/unit/shared/presentation/components/brand-assets.test.ts` (Node environment) to cover:

- The shared artwork constants provide the expected mark/wordmark path data and view boxes.
- The static brand SVGs (`public/brand/spendy-mark.svg`, `public/brand/spendy-logo.svg`, and `src/app/icon.svg`) are readable SVG documents and every local `url(#...)` reference resolves to an `id` in the same file, preventing the dangling `clip-path` regression.

Do not add DOM/component rendering dependencies or `.tsx` tests; verify rendered logo markup, favicon metadata, theme behavior, and visuals manually via production build output.

## Risks / Trade-offs

- **Light-theme palette does not exist yet** → Use semantic `text-on-surface` and the `--brand` token so the logo adapts automatically when Phase 2.5 adds light tokens; verify with a simulated CSS variable override in the browser and revisit `--brand` only if light contrast needs adjustment.
- **Mark paths from `spendy-mark.svg` are rounded to two decimals while the full logo source has more precision** → Use the shared mark paths translated by `(203, 113)` and compare the rendered logo against `public/brand/spendy-logo.svg`; if any visible difference appears, use the higher-precision paths from the full logo in the shared artwork module.
- **Favicon caching can hide the new icon during verification** → Verify the built HTML `<link rel="icon">`, fetch the icon route directly, and check the tab in a fresh browser profile/hard reload.
- **Narrow isotipo in a square favicon may look small at 16px** → Keep the square viewBox so the mark is not distorted; clean up the SVG and verify tab legibility at browser scale before considering a background tile.

## Migration Plan

No data or route migration is required. Deploy the token/component/page changes with the existing removed `favicon.ico`; rollback is a normal revert of the change if branding needs to be rolled back. Browser favicon caches may retain the old icon briefly after deployment.

## Open Questions

None blocking. The final light-theme brand green can be confirmed when Phase 2.5 introduces light palette tokens; the token override keeps that decision local to CSS.
