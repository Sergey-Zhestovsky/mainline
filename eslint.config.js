import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import boundaries from 'eslint-plugin-boundaries';
import { importX } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Architecture layers. Each layer may import only the
// layers listed for it; anything else fails lint in CI.
//   app  = routes/, components/, hooks/  -> ui, data, core
//   ui   = design-system components      -> nothing app-level
//   data = repositories, Dexie, schemas  -> core
//   core = pure TS, no React/Dexie/DOM   -> (only chessops, pgn-parser)
const layers = [
  { type: 'app', pattern: ['src/routes', 'src/components', 'src/hooks'] },
  { type: 'ui', pattern: 'src/ui' },
  { type: 'data', pattern: 'src/data' },
  { type: 'core', pattern: 'src/core' },
];

// docs/coding-guidelines.md, "Import order": reach outside the current folder through `@/`.
const noParentImports = {
  regex: '^\\.\\./',
  message: 'Import modules outside the current folder through `@/`, not `../`.',
};

export default defineConfig([
  globalIgnores([
    'dist',
    'dev-dist',
    'storybook-static',
    'coverage',
    'playwright-report',
    'test-results',
    'src/routeTree.gen.ts',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    // prettier turns off rules that fight Prettier; it comes before our own rules so that
    // `curly` below stays on (add braces if Prettier wraps a brace-less statement).
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      importX.flatConfigs.recommended,
      importX.flatConfigs.typescript,
      prettier,
    ],
    plugins: { unicorn },
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({ alwaysTryTypes: true, project: './tsconfig.app.json' }),
      ],
    },
    rules: {
      // ESLint core: correctness and clarity. Formatting is left to Prettier.
      'array-callback-return': 'warn',
      'curly': ['error', 'multi-line'],
      'eol-last': 'error',
      'eqeqeq': ['error', 'always'],
      'grouped-accessor-pairs': ['error', 'getBeforeSet'],
      'no-constructor-return': 'error',
      'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
      'no-extend-native': 'error',
      'no-extra-bind': 'error',
      'no-implied-eval': 'error',
      'no-lone-blocks': 'error',
      'no-loop-func': 'warn',
      'no-multi-assign': 'error',
      'no-new': 'error',
      'no-new-func': 'error',
      'no-new-wrappers': 'error',
      'no-proto': 'error',
      'no-return-assign': ['error', 'except-parens'],
      'no-self-compare': 'error',
      'no-unmodified-loop-condition': 'warn',
      'no-unneeded-ternary': 'error',
      'no-useless-call': 'error',
      'no-useless-computed-key': 'warn',
      'no-useless-concat': 'warn',
      'no-useless-rename': 'error',
      'no-useless-return': 'error',
      'prefer-const': ['warn', { destructuring: 'all' }],
      'prefer-object-spread': 'error',
      'prefer-regex-literals': 'error',
      'prefer-template': 'warn',
      'spaced-comment': ['error', 'always', { markers: ['/'] }],
      'symbol-description': 'error',
      'yoda': 'error',

      // TypeScript.
      // docs/coding-guidelines.md, "Naming". `Register` is TanStack Router's augmentation interface.
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'interface',
          format: ['PascalCase'],
          prefix: ['I'],
          filter: { regex: '^Register$', match: false },
        },
        { selector: 'enum', format: ['PascalCase'], prefix: ['E'] },
        { selector: 'enumMember', format: ['PascalCase'] },
      ],
      '@typescript-eslint/no-explicit-any': ['error', { ignoreRestArgs: true }],
      // Unused parameters are already reported by tsc (noUnusedParameters).
      '@typescript-eslint/no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }],

      // Imports. Layer direction is checked by boundaries below.
      // docs/coding-guidelines.md, "Exports": no barrel files.
      'import-x/avoid-barrel-files': ['error', { amountOfExportsToConsiderModuleAsBarrel: 0 }],
      // Catches cycles within a layer.
      'import-x/no-cycle': 'error',
      // docs/coding-guidelines.md, "Import order".
      'import-x/order': [
        'error',
        {
          'groups': ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
          'pathGroups': [{ pattern: '@/**', group: 'internal' }],
          'newlines-between': 'always',
          'alphabetize': { order: 'asc', caseInsensitive: true },
        },
      ],

      // unicorn.
      'unicorn/consistent-destructuring': 'error',
      'unicorn/custom-error-definition': 'error',
      'unicorn/error-message': 'error',
      'unicorn/new-for-builtins': 'error',
      'unicorn/no-instanceof-builtins': 'error',
      'unicorn/no-new-array': 'error',
      'unicorn/no-this-assignment': 'error',
      'unicorn/no-unreadable-array-destructuring': 'error',
      'unicorn/no-useless-fallback-in-spread': 'error',
      'unicorn/no-useless-promise-resolve-reject': 'error',
      'unicorn/no-useless-spread': 'error',
      'unicorn/prefer-array-find': 'error',
      'unicorn/prefer-code-point': 'error',
      // Its fix turns import-then-export into `export … from`, i.e. a re-export; we don't re-export.
      'unicorn/prefer-export-from': 'off',
      'unicorn/prefer-node-protocol': 'error',
      'unicorn/prefer-number-properties': 'error',
      'unicorn/prefer-optional-catch-binding': 'error',
    },
  },
  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    plugins: { '@stylistic': stylistic },
    rules: {
      // docs/coding-guidelines.md, "Blank lines around blocks". `block-like` covers statements that
      // end in a braced block: if, for, while, do-while, try-catch, switch and function declarations.
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: '*', next: 'block-like' },
        { blankLine: 'always', prev: 'block-like', next: '*' },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    rules: {
      'no-console': 'error',
      'no-restricted-imports': ['error', { patterns: [noParentImports] }],
      // Any use of `import.meta.env` other than static member access (`import.meta.env.VITE_FOO`)
      // makes Vite inline the whole env object into the client bundle, leaking every VITE_* value,
      // including ones a host injects (e.g. Vercel's git metadata).
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'UnaryExpression[operator="typeof"] > MemberExpression[object.type="MetaProperty"][object.meta.name="import"][property.name="env"]',
          message:
            '`typeof import.meta.env` inlines the entire env object into the bundle. Use `typeof import.meta`, then reference keys directly: `import.meta.env?.VITE_FOO`.',
        },
        {
          selector:
            'MemberExpression[computed=true][object.type="MemberExpression"][object.object.type="MetaProperty"][object.object.meta.name="import"][object.property.name="env"]',
          message:
            'Computed access on `import.meta.env[...]` inlines the entire env object into the bundle. Use a literal key: `import.meta.env.VITE_FOO`.',
        },
        {
          selector:
            'SpreadElement[argument.type="MemberExpression"][argument.object.type="MetaProperty"][argument.object.meta.name="import"][argument.property.name="env"]',
          message:
            'Spreading `...import.meta.env` inlines the entire env object into the bundle. Reference specific keys instead.',
        },
        {
          selector:
            'VariableDeclarator[init.type="MemberExpression"][init.object.type="MetaProperty"][init.object.meta.name="import"][init.property.name="env"]',
          message:
            'Aliasing `import.meta.env` inlines the entire env object into the bundle. Reference specific keys directly: `import.meta.env.VITE_FOO`.',
        },
      ],
    },
  },
  {
    // Route files export `Route`; TanStack Router's code splitting handles their HMR.
    files: ['src/routes/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': layers,
      'import/resolver': { typescript: { project: './tsconfig.app.json' } },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: { to: { element: { types: ['app', 'ui', 'data', 'core'] } } },
            },
            { from: { element: { type: 'ui' } }, allow: { to: { element: { type: 'ui' } } } },
            {
              from: { element: { type: 'data' } },
              allow: { to: { element: { types: ['data', 'core'] } } },
            },
            { from: { element: { type: 'core' } }, allow: { to: { element: { type: 'core' } } } },
          ],
        },
      ],
    },
  },
  {
    // core/ stays pure: no React, Dexie, DOM or UI packages, so it runs in the PGN worker
    // and in unit tests without a browser.
    files: ['src/core/**/*.ts'],
    ignores: ['src/core/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noParentImports,
            {
              regex: '^(?!chessops(/|$)|@mliebelt/pgn-parser$|\\.{1,2}/|@/core/)',
              message:
                'core/ may import only chessops, @mliebelt/pgn-parser and other core/ modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['*.config.{js,ts}', 'scripts/**/*.{js,mjs}', 'e2e/**/*.ts', '.storybook/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
]);
