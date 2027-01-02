# Proposal

## Why

The supplied Spendy SVG logo has fixed colors: its dark wordmark disappears on dark surfaces, while the previous login mark and visible brand text are not the official brand artwork. The app also still relies on the default Next.js favicon. Phase 1.9 introduces a theme-aware brand identity so the logo adapts to light and dark surfaces, remains recognizable through its green `$` isotipo, and gives the browser tab the Spendy mark.

## What Changes

- Add a semantic brand green token (`--brand` / `--color-brand`, `#03ba7b`) with the same default in light and dark themes, separate from the UI `--primary` token and ready to be overridden per theme if light-theme contrast requires it.
- Add reusable inline SVG brand components under `src/shared/presentation/components/`: `BrandLogo` (full logo whose wordmark follows the semantic foreground color and whose `$` isotipo uses the brand green) and `BrandMark` (green isotipo, decorative).
- Keep brand components presentational and translation-agnostic, with caller-provided accessible names, class overrides merged through `tailwind-merge`, and no `"use client"` directive.
- Replace the visible brand text and old inline `$` mark on the login and public welcome surfaces with the full `BrandLogo`.
- Replace the default Next.js favicon with the `$` isotipo SVG through the App Router `icon.svg` convention, removing the invalid `clip-path` reference from the isotipo/favicon SVG assets.
- Document the brand components, brand token, asset conventions, and favicon metadata.

## Capabilities

### New Capabilities

- `brand-identity`: Provides theme-aware Spendy logo and isotipo components, the brand green token, accessible brand presentation on public/auth surfaces, and the isotipo-based favicon.

### Modified Capabilities

<!-- None: existing capability requirements remain unchanged. -->

## Impact

- Shared presentation components: new brand artwork constants, `brand-logo.tsx`, and `brand-mark.tsx`.
- Styling: new `--brand` token and Tailwind color mapping in `src/app/globals.css`; no existing semantic token values change.
- Pages: `src/app/auth/login/page.tsx` and `src/app/page.tsx` compose `BrandLogo`; auth behavior, copy, routes, forms, and translations remain unchanged.
- Assets/metadata: `src/app/icon.svg` and `public/brand/spendy-mark.svg` are cleaned of the dangling clip-path reference; `src/app/favicon.ico` stays removed.
- Tests and documentation: asset-integrity unit test plus architecture and brand documentation updates. No database, auth gateway, Server Action, schema, or service-worker changes.
