# Mainline

Chess opening drills from the user's own PGN repertoire. MVP 1 is a static, local-only web app: no backend, all data in IndexedDB on the device, works offline.

## Sources of truth

- Product requirements (`FR-*`, `UX-*`, `MSG-*` IDs) and technical requirements (data model, PGN pipeline, training engine) live in the project's Claude Doc: [PRD](https://claude.ai/artifact/TKKKjPRzLmm89B214LYqf9#fa9aa622-3872) and [TRD — MVP 1](https://claude.ai/artifact/TKKKjPRzLmm89B214LYqf9#e1b4b7b3-c4bc). Read the relevant section before building a feature, and follow it.
- UI design: [Mainline app — UI design](https://claude.ai/artifact/NSAghLjLBj8JPrwdcGhYTd). Its tokens are mirrored in `src/styles/app.css`.

## Commands

- `pnpm dev`, `pnpm build`, `pnpm test`, `pnpm bench`, `pnpm test:e2e`, `pnpm lint`, `pnpm typecheck`, `pnpm format`
- `pnpm bench` runs the performance budgets (`*.bench.ts`); a budget that is missed fails it, and CI runs it.
- `pnpm ci` runs the whole CI gate locally. Run at least `pnpm typecheck && pnpm lint && pnpm test` before calling work done.
- pnpm 12 is pinned for this project; packages published less than 24 hours ago are refused by design.

## Coding guidelines

@docs/coding-guidelines.md

## Git workflow

@docs/git-workflow.md
