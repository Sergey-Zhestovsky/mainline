# Git workflow

How work moves from a branch to production.

## Branches

| Branch                  | What it is                                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `main`                  | The integration branch. It always builds and passes `pnpm typecheck && pnpm lint && pnpm test`. |
| `prod`                  | What's deployed. It fast-forwards to `main` on a release; only hotfixes are merged into it.     |
| Host branch             | Gathers the parts of a larger feature, such as the UI components. One PR takes it to `main`.    |
| Part or change branches | One part of a feature, or one small change. Short-lived.                                        |

A push to `prod` runs the CI gate and deploys only if it passes (`.github/workflows/ci.yml`).

## Host branch

A feature made of several parts that only make sense together, such as the UI components, gets a host branch:

1. Cut the host from `main` and push it, e.g. `feat/ui-components`.
2. Cut each part from the host, e.g. `feat/ui-switch`.
3. Open a PR for each part, with the host (or the part it builds on) as its base.
4. When the feature is done, open one PR from the host to `main`.

## Releases

Each deploy is a new version, `MAJOR.MINOR.PATCH` from `package.json`. While the app is `0.x`, a release with new features or changed behavior raises MINOR and a release with only fixes raises PATCH.

1. Write the release notes as a draft GitHub Release for the new version, e.g. `v0.2.0`. Claude writes them with the `/changelog` skill. Drafts are visible only to people who can push to the repository, and you can edit them on GitHub until they're published.
2. Raise the version in `package.json` on a branch from `main`, e.g. `chore/release-0-2-0`.
3. Merge it to `main` through a PR titled "Release 0.2.0".
4. Fast-forward `prod` to `main` and push it: `git push origin main:prod`. Don't open a PR to `prod` for this: merging one through GitHub adds a commit that `main` doesn't have.

The push runs the CI gate, which fails if the version is already released from another commit or has no draft release. After the deploy, CI publishes the draft, which tags the deployed commit `v0.2.0`. Don't create version tags by hand.

## Hotfixes

A fix that can't wait for the next release goes straight to `prod`:

1. Cut `fix/<short-description>` from `prod`, fix it, raise PATCH, and draft its release (`/changelog`).
2. Open a PR into `prod` and merge it. CI deploys and releases it as above.
3. Open a PR from `prod` to `main` and merge it with a merge commit, not squash, so `main` contains `prod` again. Until then the next `git push origin main:prod` is rejected.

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

Examples: `feat/ui-switch`, `fix/pgn-nag-parsing`, `refactor/data-chapter-repo`, `chore/bump-vite`, `chore/release-0-2-0`, `docs/git-workflow`.

## Commits

- Commit messages and PR titles are plain imperative sentences: "Add Switch component", "Fix NAG parsing in variations". Don't use Conventional Commit prefixes.
