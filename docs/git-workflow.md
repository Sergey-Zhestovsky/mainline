# Git workflow

How work moves from a branch to production.

## Branches

| Branch                  | What it is                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `main`                  | The integration branch. It always builds and passes `pnpm typecheck && pnpm lint && pnpm test`. |
| `prod`                  | What's deployed. It only fast-forwards to a commit already on `main`. Nobody commits to it.     |
| Host branch             | Gathers the parts of a larger feature, such as the UI components. One PR takes it to `main`.    |
| Part or change branches | One part of a feature, or one small change. Short-lived.                                        |

A push to `prod` runs the CI gate and deploys only if it passes (`.github/workflows/ci.yml`).

## Host branch

A feature made of several parts that only make sense together, such as the UI components, gets a host branch:

1. Cut the host from `main` and push it, e.g. `feat/ui-components`.
2. Cut each part from the host, e.g. `feat/ui-switch`.
3. Open a PR for each part, with the host (or the part it builds on) as its base.
4. When the feature is done, open one PR from the host to `main`.

## Branch names

```
<type>/<short-description>
```

- Lower-case kebab-case, ASCII only, about 40 characters at most.
- Don't put requirement IDs, ticket numbers or people's names in branch names.
- `type` says what kind of change it is:

  | Type       | For                                        |
  | ---------- | ------------------------------------------ |
  | `feat`     | New behavior or a new component            |
  | `fix`      | A bug fix                                  |
  | `refactor` | A code change that doesn't change behavior |
  | `perf`     | A performance improvement                  |
  | `test`     | Tests only                                 |
  | `docs`     | Documentation only                         |
  | `chore`    | Dependencies, tooling, config              |
  | `ci`       | GitHub Actions and the deploy pipeline     |

Examples: `feat/ui-switch`, `fix/pgn-nag-parsing`, `refactor/data-chapter-repo`, `chore/bump-vite`, `docs/git-workflow`.

## Commits

- Commit messages and PR titles are plain imperative sentences: "Add Switch component", "Fix NAG parsing in variations". Don't use Conventional Commit prefixes.
