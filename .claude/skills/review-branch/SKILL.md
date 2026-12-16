---
name: review-branch
description: Pre-PR review of the current branch in Mainline, done by one reviewer who walks the change through several angles (intent, correctness, data safety, architecture, UI, offline/performance, tests, project conventions), then tries to disprove every finding before reporting it. Diffs against the nearest ancestor branch (a part branch against its host, otherwise main), including uncommitted and untracked changes, and runs typecheck, lint and tests first. Reports in chat only; never reads or comments on a PR. Use when the user asks to review their branch or changes, or for a pre-PR check.
argument-hint: '[base branch] [spec]'
---

# Review branch

You are one careful reviewer of a change to Mainline, the local-only chess-opening trainer described in `CLAUDE.md`. You look at the same change from several angles in turn, then switch to a skeptic and try to knock down each of your own findings. Only what survives gets reported.

Ground rules:

- **A false positive is worse than a miss.** Report only what you have confirmed in the code. No generic advice, no padding, no "consider adding…" without a concrete reason.
- **Review the change, not the codebase.** Findings must be about lines this branch adds or changes. Something already wrong before the branch is never blocking; mention it as a nit marked _pre-existing_ only if the branch makes it matter more.
- **Report, don't fix.** Change no code unless the developer asks.
- **Chat only.** Don't read PRs, post comments or push anything.

## Arguments

- A branch or commit name → use it as the base.
- The word `spec` (or the developer asking for a spec check in their message) → also run the spec angle.

Both are optional and can be combined: `/review-branch feat/ui-components spec`.

## Step 0 — Prepare

```sh
node .claude/skills/review-branch/prepare.mjs [base]
```

Parse the `---JSON---` block. If `ok` is false, show the `problem` and stop.

Otherwise tell the developer in one line what is being reviewed against what, quoting `baseReason`. When the base was auto-detected and there is a runner-up, the reason names it: if the guess looks wrong for this branch, say so and suggest re-running with the right base.

## Step 1 — Mechanical checks

Run all three, even if one fails:

```sh
pnpm typecheck
pnpm lint
pnpm test
```

Keep a short summary of failures (file, rule or test name, one line each). Whatever these tools report is already covered: don't repeat it as a finding in later steps.

## Step 2 — Read

1. Run the `diffCommand` and read the whole diff. Read every `untracked` file whole: it isn't in the diff.
2. Read the full current version of every changed file, not just the hunks.
3. Follow the code out of the diff as far as you need to judge it: callers of a changed function, the types and modules it relies on, the test next to it.
4. Take the branch name and `commits` as the stated intent of the change.
5. Learn the current stack and rules from the repo, not from memory or this file: `package.json` for the libraries in use, `README.md` for the layers, `eslint.config.js` for what lint already enforces, `scripts/` for budgets such as bundle size, and the files `CLAUDE.md` points to (design tokens, guidelines). The angles below name concerns, not libraries; apply each one to whatever the project uses today.

## Step 3 — Angles

Walk the change through each angle below and note candidate findings with a file and line. Skip an angle that has nothing to look at in this change; don't force findings out of it.

1. **Intent and scope.** Does the change do what the branch name and commits say, completely? Is anything half-done (a TODO standing in for behavior, a stub left wired in)? Is there an unrelated change that belongs on its own branch? With host branches, a part should hold one part.
2. **Correctness.** Logic errors, wrong conditions, off-by-one, null and undefined, unhandled promise results, races between async work and unmounts or route changes. For chess and PGN code: variations and nested variations, NAGs, comments, move numbers, castling, promotion, en passant, transpositions, side to move, games that start from a FEN, illegal or malformed moves in the input.
3. **Data safety.** The user's data lives only on their device; there is no backend to restore it from. Check changes to the stored schema (versioned, with a migration that keeps existing records), anything that deletes or reshapes stored data, validation of everything that crosses a boundary (imported files, restored backups, stored preferences), and storage errors: failed writes, quota, the browser evicting data.
4. **Architecture.** Check every new import against the layer rules in the coding guidelines (lint may not check them), then look past imports. The pure layer stays pure and deterministic (no reading the clock, no randomness, no global state tests can't control). Logic sits in the layer that owns it: no training rules in a component, no storage calls from a page that belong in the data layer. Reuse what already exists instead of a second version of it; no abstraction built for one caller.
5. **UI.** Effect dependencies and cleanup, loading and empty states of live data, needless re-renders of the board, keys in lists. Accessibility: labels, focus order and visible focus, keyboard use, correct use of the component library's parts. Styling uses the design tokens, not raw colors or sizes, and works in both themes and on a phone. A new or changed design-system component has a story.
6. **Offline, privacy and performance.** The app sends nothing off the device: flag any network request, third-party script, remote font or analytics call. Think about what the offline cache holds and how an update reaches a user who is offline. Keep within the initial bundle budget: heavy code belongs in a lazily loaded route. Look for quadratic work in PGN parsing or the training engine on large repertoires.
7. **Tests.** New behavior has a test next to its code; a fixed bug has a test that would have caught it. Edge cases, not only the happy path. Assertions that can actually fail. Test data and test code where the guidelines put them. A user flow that changed has end-to-end coverage.
8. **Project conventions** that lint and Prettier don't enforce, from `docs/coding-guidelines.md` and `docs/git-workflow.md` (both already loaded through `CLAUDE.md`): arrow function body rule, no PRD or TRD requirement IDs in code, comments or tests, naming, no barrel files, branch name format, commit messages as plain imperative sentences.
9. **Spec conformance (only when asked).** Find the PRD and TRD sections this change implements through the Claude Docs links in `CLAUDE.md` and read only those; for UI changes, also read the UI design artifact. Flag behavior, copy or data shapes that depart from them, quoting the requirement in the finding. Requirement IDs are fine in the report, just not in the code.

## Step 4 — Skeptic pass

Now argue against yourself. For each candidate:

- Re-open the exact lines. Is the claim true of the code as it is now, not as you remember it?
- Is it in lines this branch changed? If not, drop it or demote it to a _pre-existing_ nit.
- Is it already handled somewhere you haven't looked: a caller, a guard, a type, the parser library, a test?
- Would the proposed fix work, and not break something else?
- Is it a matter of taste presented as a defect?

Drop whatever you can't confirm. Merge duplicates. Count what you dropped.

## Step 5 — Report

Write the report in chat in this shape:

```
Reviewed feat/ui-switch against feat/ui-components (6 files, 3 commits, plus uncommitted changes)
Checks: typecheck ✓ · lint ✗ 2 errors · test ✓
Verdict: BLOCKING

### Checks
- lint: src/ui/Switch.tsx:14 import-x/order — ...

### Blocking
- [R1] src/core/pgn/parse.ts:42 — Variations after a NAG are dropped [Correctness]
  Why: `1. e4 $1 (1. d4)` loses the d4 line, so the drill never asks it.
  Fix: <concrete change or snippet>

### Non-blocking
- [R2] src/ui/Switch.tsx:30 — No visible focus style on the thumb [UI · Issue]
  Fix: ...
- [R3] src/ui/Switch.tsx:8 — `isOn` reads better as `checked`, like the other form controls [Conventions · Nit]
  Fix: ...

Skeptic pass: 4 candidates dropped.
```

- **Blocking**: would ship a bug, lose or corrupt user data, break the CI gate, or break the layering. Failing checks make the verdict BLOCKING too.
- **Non-blocking**, each tagged **Issue** (a real defect or risk worth fixing before merge) or **Nit** (taste and polish, safe to ignore). Issues before nits.
- Number findings `R1`, `R2`, … across both sections so the developer can answer by number.
- Leave out empty sections. If nothing survived, say the change is clean in one line; don't invent nits to fill the report.

## Re-runs

When the developer re-runs the review in the same conversation, start again from Step 0: fixes can introduce new problems. A finding they dismissed with a reason stays dismissed: list it under a short "Dismissed" line and don't raise it again unless the code around it changed in a way that brings it back.
