# Design

## Context

See `proposal.md` for motivation. The repository already exposes the required scripts (`pnpm lint`, `pnpm typecheck`, `pnpm test:unit`) and pins pnpm via `packageManager: pnpm@12.30.1`. There is no `.github/workflows/` directory and no Node version file.

Constraints:
- CI must not require Supabase/DB secrets for this phase.
- The workflow should validate the same commands developers run locally.
- The user will protect `main` in GitHub so changes land through pull requests (GitHub UI action, not repo code).

## Goals / Non-Goals

**Goals:**
- Run lint, typecheck, and unit tests automatically in GitHub Actions.
- Pin Node version for local/CI consistency.
- Keep the workflow minimal and deterministic.

**Non-Goals:**
- Build, deploy, preview, E2E, or database migration jobs.
- Branch protection automation (manual GitHub setting).
- Adding secrets or environment-specific configuration.

## Decisions

### 1. Triggers: `pull_request` and `push` to `main`
- **Decision:** Trigger CI on `pull_request` and on `push` to `main`.
- **Rationale:** `pull_request` is the enforcement gate once `main` is protected. Keeping `push` to `main` also records post-merge status on the default branch. This matches the common recommended pattern.
- **Alternatives considered:**
  - `pull_request` only: sufficient with strict PR-only merges, but loses post-merge main status signal.

### 2. Single job with sequential checks
- **Decision:** Use one `quality` job that runs checkout, setup, install, lint, typecheck, then unit tests.
- **Rationale:** Simple, low duplication, and enough for current repo size.
- **Alternatives considered:**
  - Parallel jobs per check: faster isolation but duplicates setup/install overhead.

### 3. Node/pnpm setup from repository pins
- **Decision:** Add `.nvmrc` with Node `22` and configure Actions with `pnpm/action-setup` (reads `packageManager`) plus `actions/setup-node` (`node-version-file: '.nvmrc'`, pnpm cache). Install with `pnpm install --frozen-lockfile`.
- **Rationale:** Keeps Node version explicit for local tools and CI; avoids duplicating the pnpm version already pinned in `package.json`.
- **Alternatives considered:**
  - Hardcode Node/pnpm versions in workflow only: works but hides local Node expectation.
  - Corepack-only setup: possible, but `pnpm/action-setup` is explicit and common.

### 4. Minimal permissions and no secrets
- **Decision:** Set `permissions: contents: read`; do not define env/secrets.
- **Rationale:** Least privilege and matches the checks' needs.

## Risks / Trade-offs

- [Actions disabled / branch not protected] CI file alone does not enforce merges. → User enables Actions if needed and configures branch protection in GitHub settings.
- [Environment drift] Different Node versions can change behavior. → `.nvmrc` + `node-version-file` pin Node 22.
- [Lockfile drift] Unfrozen installs can hide dependency changes. → `--frozen-lockfile`.

## Migration Plan

1. Create `.nvmrc` and `.github/workflows/ci.yml`.
2. Push branch and open PR to confirm the workflow runs.
3. Configure GitHub branch protection to require the CI check. Rollback is reverting the workflow commit.

## Open Questions

- None.
