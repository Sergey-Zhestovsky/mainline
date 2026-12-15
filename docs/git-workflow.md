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

## Small changes

A fix, a dependency bump or a doc change goes straight to `main`:

1. Cut a branch from the latest `main`.
2. Open a PR to `main`.
3. After review, squash-merge it and delete the branch.

## Larger features: a host branch

A feature made of several parts that only make sense together, such as the UI components, gets a host branch:

1. Cut the host from `main` and push it, e.g. `feat/ui-components`.
2. Cut each part from the host, e.g. `feat/ui-switch`. A part that needs another part that isn't merged yet is cut from that part's branch.
3. Open a PR for each part, with the host (or the part it builds on) as its base, so it can be reviewed and commented on.
4. After review, the host's owner merges the part into the host locally and pushes the host. GitHub then marks the part's PR as merged.

   ```sh
   git switch feat/ui-components
   git merge --no-ff feat/ui-switch
   git push
   ```

5. When the feature is done, open one PR from the host to `main`. Merge it with a merge commit, not a squash, so each part stays visible in the history.

Keep a long-running host current by merging `main` into it.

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
- A host branch and its parts share the scope: `feat/ui-components` hosts `feat/ui-switch` and `feat/ui-modal`.
- Don't put requirement IDs, ticket numbers or people's names in branch names.

Examples: `feat/ui-switch`, `fix/pgn-nag-parsing`, `refactor/data-chapter-repo`, `chore/bump-vite`, `docs/git-workflow`.

## Commits and pull requests

- Commit messages and PR titles are plain imperative sentences: "Add Switch component", "Fix NAG parsing in variations". Don't use Conventional Commit prefixes.
- The PR description says what changed and why, and how it was checked.
- Don't rewrite history that has been pushed: other branches may be built on it. To pick up changes from a branch's base, merge the base into it.

## Before opening a pull request

```sh
pnpm typecheck && pnpm lint && pnpm test
```

For UI work, also run `pnpm build-storybook` and check the stories in both themes. `pnpm ci` runs the full gate that guards `prod`.
