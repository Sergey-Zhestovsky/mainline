# Git workflow

How work moves from a branch to production.

## Trunk-based development

- `main` is the trunk. It always builds and passes `pnpm typecheck && pnpm lint && pnpm test`.
- Work on a short-lived branch cut from the latest `main`. Aim to merge it within a day or two.
- Keep each pull request small, and make it do one thing. Split bigger work into a series of PRs that each leave `main` working.
- There are no long-lived feature, develop or release branches. Merge unfinished features but leave them unreachable (not routed, not linked) instead of keeping them on a branch.
- If a branch needs another one that hasn't merged yet, base it on that branch and say so in the PR. Rebase it onto `main` once the first one merges.
- `prod` is what's deployed. A push to `prod` runs the CI gate and deploys only if it passes (`.github/workflows/ci.yml`). Nobody commits to `prod`; it only fast-forwards to a commit already on `main`.

## Branch names

```
<type>/<scope>-<short-description>
```

- Lower-case kebab-case, ASCII only, about 40 characters at most.
- `type` says what kind of change it is:

  | Type       | For                                         |
  | ---------- | ------------------------------------------- |
  | `feat`     | New behaviour or a new component            |
  | `fix`      | A bug fix                                   |
  | `refactor` | A code change that doesn't change behaviour |
  | `perf`     | A performance improvement                   |
  | `test`     | Tests only                                  |
  | `docs`     | Documentation only                          |
  | `chore`    | Dependencies, tooling, config               |
  | `ci`       | GitHub Actions and the deploy pipeline      |

- `scope` is the area of the app: `ui`, `board`, `pgn`, `training`, `data`, `routes`, `pwa`. Leave it out when none fits.
- Don't put requirement IDs, ticket numbers or people's names in branch names.

Examples: `feat/ui-switch`, `fix/pgn-nag-parsing`, `refactor/data-chapter-repo`, `chore/bump-vite`, `docs/git-workflow`.

## Commits and pull requests

- Commit messages and PR titles are plain imperative sentences: "Add Switch component", "Fix NAG parsing in variations". Don't use Conventional Commit prefixes.
- The PR description says what changed and why, and how it was checked.
- PRs land by squash merge, so the PR title becomes the commit message on `main`. The branch is deleted after merging.
- To pick up new commits from `main`, rebase the branch onto it. Don't merge `main` into the branch.

## Before opening a pull request

```sh
pnpm typecheck && pnpm lint && pnpm test
```

For UI work, also run `pnpm build-storybook` and check the stories in both themes. `pnpm ci` runs the full gate that guards `prod`.
