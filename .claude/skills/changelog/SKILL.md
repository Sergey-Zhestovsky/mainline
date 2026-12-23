---
name: changelog
description: Prepares a Mainline release - picks the next version, raises it in package.json and writes its release notes as a draft GitHub Release, from the changes since the last release, for the people who use the app. Works on a release branch from main, or on a hotfix branch from prod. Use when the user asks to prepare a release, cut a version, or write the changelog or release notes.
argument-hint: '[major|minor|patch|<version>]'
---

# Changelog

You prepare the next release of Mainline: its version and its release notes. The notes live only in GitHub Releases: you save them as a draft, and CI publishes the draft when the version deploys. The release and hotfix flow is in `docs/git-workflow.md`.

## Arguments

- `major`, `minor`, `patch` or an exact version → use it.
- Nothing → choose it yourself (step 2) and say why.

## Step 1 — Find what changed

1. Find the last release: `git describe --tags --abbrev=0 --match "v*"` on the branch the release starts from (`main` for a release, `prod` for a hotfix). With no tag, take the whole history: this is the first release.
2. List what reached the branch since then: `git log <tag>..HEAD --first-parent --format="%h %s%n%b"`. A squash-merged PR is one commit titled after the PR; a merged PR is "Merge pull request #N", with the PR title in its body.
3. For each PR, read its summary when the title isn't enough: `gh pr view <N> --json title,body`. Read the code itself when you can't tell what a user would notice.
4. Read the last few releases (`gh release list`, then `gh release view <tag>`), so the new notes match them and don't repeat them.

## Step 2 — Choose the version

Versions are `MAJOR.MINOR.PATCH`, the current one in `package.json`. While it is `0.x`:

- MINOR: anything new a user can see or do, or behavior that changed.
- PATCH: only fixes. A hotfix is always PATCH.
- MAJOR stays 0 until the user decides the app is 1.0.

Raise it with `pnpm version <version> --no-git-tag-version`. Don't create tags: CI tags the commit when it publishes the release.

## Step 3 — Write the notes

Write them to a file in the scratchpad, in this shape. The release title already names the version, so the notes have no heading of their own:

```md
One or two sentences on what this release is about, if there is a theme.

### Added

- Export a whole chapter as one PGN file.

### Changed

- Hints now show the piece to move before the square.

### Fixed

- Moves after a comment in a variation are no longer skipped in drills.
```

- Sections, in this order and only when they have items: Added, Changed, Fixed, Removed.
- Write for the people who use the app, not for developers. Say what they can now do or what now works, in plain words they know from the app's screens. No code names, file names, PR numbers or requirement IDs.
- Leave out what users can't notice: refactors, tests, CI, tooling, dependency bumps, docs. Keep a change of that kind only when they would notice it, e.g. faster import of large files, or the app working offline.
- Say it first and clearly when a change touches the user's saved data: a new backup format, data that is converted on update, or a backup older versions can't restore.
- One line per change, starting with a verb or the thing that changed. Merge PRs that are one change to a user. American spelling.
- Never claim what you haven't confirmed in the code or the PR.

## Step 4 — Review, then save the draft

1. Show the user the version and the notes, and say which changes you left out and why.
2. When they agree, save the draft: `gh release create v<version> --draft --title v<version> --notes-file <file>`. If a draft for that version already exists, update it instead: `gh release edit v<version> --notes-file <file>`. Never publish it: CI does that after the deploy.
3. Commit, open the PR or push only when the user asks. The commit message and PR title are "Release <version>"; the branch is `chore/release-<version with dashes>` for a release, or the hotfix's own `fix/` branch.
