# Coding guidelines

Rules for everyone who writes code in this repository. Lint and Prettier enforce what they can (`pnpm lint`, `pnpm format`); this file covers the rest.

## Import order

```ts
/* eslint-disable no-console */

import fs from 'node:fs';
import path from 'node:path';

import packageA from 'package-a';
import { packageB } from 'package-b';
import type { IPackageC } from 'package-c';

import { moduleA } from '@/layer-a/module-a';
import type { IModuleB } from '@/layer-b/module-b';

import { ComponentA } from './ComponentA';
import { helperB } from './helper-b';
import './styles.css';
```

- Imports come in four groups, in this order:
  1. Node built-ins, always with the `node:` prefix (`node:fs`, not `fs`).
  2. External packages from `node_modules`, scoped (`@scope/name`) or not.
  3. Internal modules through the `@/` alias, which points to `src/` (`paths` in `tsconfig.app.json`).
  4. Relative modules inside the same module (`./`, `../`).
- Put one blank line between groups and none inside a group. Leave out a group that has no imports.
- Inside a group, sort imports alphabetically by module path, ignoring case.
- An `import type` goes in the group its path belongs to, not in a group of its own.
- Side-effect imports (`import './styles.css'`) come last in their group.
- Triple-slash directives (`/// <reference types="vitest/config" />`) and any comments above imports should be separated by one blank line.

## Exports

- No barrel files. Don't add an `index.ts` (or any module) whose job is to re-export other modules. Import each name from the module that defines it: `@/layer-a/module-a`, not `@/layer-a`.

## Layers

`src/` has five layers. A module may import only from its own layer and the layers listed for it. Lint doesn't check this, so keep to it when you write an import and look for it in review.

| Layer                              | May import                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `routes/`, `components/`, `hooks/` | `ui/`, `data/`, `core/`, `utils/`                                               |
| `ui/`                              | `utils/`                                                                        |
| `data/`                            | `core/`, `utils/`                                                               |
| `core/`                            | Nothing else in `src/`; of packages, only `chessops` and `@mliebelt/pgn-parser` |
| `utils/`                           | Nothing else in `src/`                                                          |

- `core/` is pure TypeScript: no React, no storage, no DOM. It runs in a web worker and in unit tests without a browser.
- `ui/` knows nothing about the app: no data, no routes, no chess rules. A component takes what it shows through props.
- `utils/` holds small helpers that any layer except `core/` can use, such as `cn()`. Code that belongs to one layer goes in that layer.

## Component folders in `src/ui/`

- Every top-level component in `src/ui/` has its own folder, named after the component. The folder holds the component and everything that belongs only to it:

  ```
  src/ui/
    Button/
      Button.tsx
      Button.stories.tsx
      Button.test.tsx
  ```

- A component's types and props interfaces live in its own file. Other runtime exports, such as class strings shared by two components, go in a sibling `<Name>.styles.ts`, because Fast Refresh needs a component file to export only components. Type exports don't count: they disappear at build time.
- A component that wraps one element extends that element's props: `interface IButtonProps extends Omit<ComponentProps<typeof BaseButton>, 'className'> { ... }`; a component built from several parts lists its own props: `interface IModalProps { ... }`.

## Styling

- Use the theme's tokens from `src/styles/app.css` (`text-caption`, `rounded-lg`, `shadow-menu`) instead of arbitrary values. Use an arbitrary value (`rounded-[10px]`) only when the UI design specifies a value that has no token.
- Animated movement (scale, translate) stops under reduced motion: add `motion-reduce:transition-none` next to the transition. Color fades can stay.

## Functions

- React components and hooks are `function` declarations: `export function Button() { ... }`, `export function useToast() { ... }`. Every other function, exported or not, is a `const` arrow function: `export const parsePgn = (text: string) => { ... };`.
- An arrow function whose body fits on one line (after Prettier) may use an expression body. If it spans more than one line, wrap the body in brackets with an explicit `return`.

  ```ts
  // One line: expression body is fine.
  const isBoth = (side: TTargetSide) => side === 'both';

  // More than one line: use braces.
  const toChapter = (record: IChapterRecord) => {
    return {
      id: record.id,
      name: record.name,
    };
  };
  ```

## Blank lines around blocks

- Put a blank line before and after every statement that ends in a braced block: `if () { }`, `for () { }`, `while () { }`, `do { } while ()`, `try { } catch { }`, `switch () { }` and `function name() { }`. A block that opens or closes its parent block needs no blank line on that side.
- A one-line `if` without braces (`if (!theme) return;`) needs no blank lines of its own.

  ```ts
  const prefs = readPrefs();

  if (!prefs) {
    return defaultTheme;
  }

  if (prefs.theme === 'auto') return systemTheme();
  return prefs.theme;
  ```

## Comments

- Don't cite PRD or TRD requirement IDs or section names in code, comments, tests or other repo files (`UX-1.5`, `FR-6.1`, `TRD "Architecture"`). They change as the docs evolve and tell a reader of the code nothing. Say in plain words what the code does and why.

## Naming

- Interfaces start with `I`, type aliases with `T`, enums with `E`: `IChapterRecord`, `TSideChipSide`, `ETargetSide`.
- Type and enum names are singular, not plural: `ETargetSide`, not `ETargetSides`.
- A prop that sets aria- attributes ends in `AriaLabel` (`closeAriaLabel`, `clearAriaLabel`).

## Tests

- Unit and component tests sit next to the code they test: `Button.tsx` and `Button.test.tsx` in the same folder.
- End-to-end tests (Playwright) live in `e2e/`.
- `fixtures/` holds only test data (PGN files and their expected results), shared by unit and e2e tests. No test code goes there.
