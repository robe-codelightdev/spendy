# Proposal

## Why

Phase 0 requires automated quality checks so the foundation stays green as features land. The repository has lint, typecheck, and unit test scripts but no CI workflow, so regressions are currently only caught locally.

## What Changes

- Add a GitHub Actions CI workflow that runs `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`.
- Add an `.nvmrc` file pinning Node 22 for local and CI consistency.
- Update the Phase 0.8 roadmap entry when the change is archived.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- Affected code: `.github/workflows/ci.yml`, `.nvmrc`, and `docs/implementation-roadmap.md` on archive.
- Dependencies/systems: GitHub Actions, pnpm (`packageManager` pin), Node 22.
- No application runtime, database, Supabase, or PWA behavior changes.
- Requires GitHub repository Actions to be enabled and (user action) branch protection on `main` to enforce PR-only merges; no secrets are required for this workflow.
