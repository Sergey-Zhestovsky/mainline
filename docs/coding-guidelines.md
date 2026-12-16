# Coding guidelines

Rules for everyone who writes code in this repository. Lint and Prettier enforce what they can (`pnpm lint`, `pnpm format`); this file covers the rest. When a rule here and a tool disagree, fix one of them.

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
  4. Relative modules in the same folder (`./`).
- Put one blank line between groups and none inside a group. Leave out a group that has no imports.
- Inside a group, sort imports alphabetically by module path, ignoring case.
- Reach a module outside the current folder through `@/`, not `../`.
- An `import type` goes in the group its path belongs to, not in a group of its own.
- Side-effect imports (`import './styles.css'`) come last in their group.
- Triple-slash directives (`/// <reference types="vitest/config" />`) and any comments above imports should be separated by one blank line.

## Exports

- No barrel files. Don't add an `index.ts` (or any module) whose job is to re-export other modules. Import each name from the module that defines it: `@/layer-a/module-a`, not `@/layer-a`.

## Component folders

- Each design-system component in `src/ui/` has its own folder, named after the component. The folder holds the component and everything that belongs only to it: its styles, stories and tests.

  ```
  src/ui/
    Button/
      Button.tsx
      Button.stories.tsx
      Button.test.tsx
  ```

- Every exported component has its own folder and file, named after it, so searching for a component finds its folder: `Menu/Menu.tsx`, `ConfirmDialog/ConfirmDialog.tsx`. Styles shared between components stay in the folder of the component that owns them, and the others import them through `@/`: `Menu` uses `@/ui/Popover/Popover.styles`.
- A file is named after what it exports: `ToastProvider.tsx`, `useToast.ts`. A provider and its hook may share one folder named after the feature (`Toast/`).
- A folder of related exports that isn't a single component uses a lower-case name: `icons/` holds every icon component.
- With no barrel files, an import names the folder and the file: `import { Button } from '@/ui/Button/Button'`. Inside the same folder, use `./`.
- A component's types and props interfaces live in its own file. Other runtime exports, such as class strings shared by two components, go in a sibling `<Name>.styles.ts`, because Fast Refresh needs a component file to export only components. Type exports don't count: they disappear at build time.

## Component props in `src/ui/`

- A component that wraps one element extends that element's props, `Omit`s the ones it replaces, and spreads the rest onto it. `Button` takes every prop Base UI's `Button` takes.
- A component built from several parts, such as `Modal` or `Popover`, lists its own props and gains new ones only when a screen needs them. If one part is clearly its main control, such as the input in `SearchInput` or `TextField`, it also extends that control's props and spreads the rest there.
- `className` goes on the outermost element. Combine it with the component's own classes through `cn()` from `@/utils/cn`, never a template string, so the caller's classes win when two set the same property.
- `ref` is an ordinary prop in React 19: pass it to the same element as the other props, with no `forwardRef`. If the component needs that element too, merge the two refs.

## Styling

- Use the theme's tokens from `src/styles/app.css` (`text-caption`, `rounded-lg`, `shadow-menu`) instead of arbitrary values. Use an arbitrary value (`rounded-[10px]`) only when the UI design specifies a value that has no token.
- Animated movement (scale, translate) stops under reduced motion: add `motion-reduce:transition-none` next to the transition. Color fades can stay.

## Functions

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

- Interfaces start with `I`, type aliases with `T`: `IChapterRecord`, `TTargetSide`.
- Don't use enums. Use a union of string literals instead, so callers pass a plain string without importing anything: `type TTargetSide = 'white' | 'black' | 'both'`, used as `<SideChip side="both" />`.
- Type names are singular, not plural: `TTargetSide`, not `TTargetSides`.
- A prop that sets text the user sees ends in `Label` (`label`, `confirmLabel`). A prop that sets only an accessible name, for a part with no visible text such as an icon button, ends in `AriaLabel` (`closeAriaLabel`, `clearAriaLabel`).

## Tests

- Unit and component tests sit next to the code they test: `Button.tsx` and `Button.test.tsx` in the same folder.
- End-to-end tests (Playwright) live in `e2e/`.
- `fixtures/` holds only test data (PGN files and their expected results), shared by unit and e2e tests. No test code goes there.
