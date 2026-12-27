# Tasks

## 1. CI workflow

- [x] 1.1 Create `.nvmrc` pinned to Node 22 and verify the file contains the expected version.
- [x] 1.2 Create `.github/workflows/ci.yml` with `pull_request` and `push` (main) triggers, read-only permissions, pnpm setup from `packageManager`, Node setup from `.nvmrc`, frozen-lockfile install, and steps running `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit`; verify the workflow YAML includes those triggers and commands.
- [x] 1.3 Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` locally and verify all pass.

## Workflow follow-up

- Push the branch and open a PR to confirm the GitHub Actions workflow runs.
- Configure GitHub branch protection on `main` to require the CI check and disallow direct pushes (manual GitHub setting).
- After review and approval: mark Phase 0.8 done in `docs/implementation-roadmap.md`, archive `phase-0-8-ci`, and create commits.
