# Commit Conventions

Spendy follows [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/). All commit messages MUST be written in English.

## Format

```text
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

- `type`: required and lowercase.
- `scope`: optional and lowercase, identifying the affected project area (for example `auth`, `budgets`, `expenses`, `catalogs`, `profile`, `shared`, `db`, `infra`, `docs`, `ci`, `openspec`).
- `description`: imperative mood, lowercase, no trailing period, concise (max ~72 characters).
- `body`: optional; explain **what** changed and **why**, not how. Wrap lines at 72 characters.
- `footer`: optional; use `BREAKING CHANGE: <description>` for breaking changes and `Refs: #123` / `Closes: #123` for issues.

## Types

| Type | Use when |
| --- | --- |
| `feat` | Adding a new user-facing capability. |
| `fix` | Fixing a bug or incorrect behavior. |
| `docs` | Changing documentation only. |
| `style` | Formatting or whitespace changes with no behavior change. |
| `refactor` | Restructuring code without changing external behavior. |
| `perf` | Improving performance. |
| `test` | Adding or updating tests. |
| `build` | Changing build tooling, dependencies, or packaging. |
| `ci` | Changing CI configuration or workflows. |
| `chore` | Maintenance tasks that do not fit other types. |
| `revert` | Reverting a previous commit. |

## Rules

- Use one commit per logical change; keep commits atomic and revertible.
- Do not mix refactoring with behavior changes in the same commit.
- Stage only intended files; never commit secrets, `.env*` files, or build artifacts.
- Reference the OpenSpec change when applicable, e.g. `Closes: 001-project-scaffolding` in the footer.
- Run `pnpm lint`, `pnpm typecheck`, and `pnpm test:unit` before committing when applicable.
- Do not rewrite shared history; fix forward with a new commit.

## Examples

```text
feat(expenses): add timezone-aware budget month imputation
fix(budgets): reject mutations to closed periods
docs(conventions): document commit message format
refactor(shared): extract Money value object
test(budgets): cover lazy monthly budget initialization
chore(db): add currencies seed migration
ci: run lint and unit tests on pull requests
```

Breaking change:

```text
feat(db): require base currency snapshot on expenses

BREAKING CHANGE: expenses.base_amount_cents is now NOT NULL
```

## Related Documentation

- [Coding conventions](coding-conventions.md)
- [Architecture & folder structure](architecture.md)
- [Project overview & tech stack](overview.md)
