import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import unicorn from 'eslint-plugin-unicorn';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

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
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'interface',
          format: ['PascalCase'],
          prefix: ['I'],
          filter: { regex: '^Register$', match: false },
        },
        {
          selector: 'typeAlias',
          format: ['PascalCase'],
          prefix: ['T'],
          filter: { regex: '^Story$', match: false },
        },
        { selector: 'enum', format: ['PascalCase'], prefix: ['E'] },
        { selector: 'enumMember', format: ['PascalCase'] },
      ],
      '@typescript-eslint/no-explicit-any': ['error', { ignoreRestArgs: true }],
      // Unused parameters are already reported by tsc (noUnusedParameters).
      '@typescript-eslint/no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }],

      // Imports. Which layer may import which isn't linted: see docs/coding-guidelines.md, "Layers".
      // docs/coding-guidelines.md, "Exports": no barrel files.
      'import-x/avoid-barrel-files': ['error', { amountOfExportsToConsiderModuleAsBarrel: 0 }],
      // Catches import cycles.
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
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^\\.\\./',
              message: 'Import modules outside the current folder through `@/`, not `../`.',
            },
          ],
        },
      ],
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
    files: ['*.config.{js,ts}', 'scripts/**/*.{js,mjs}', 'e2e/**/*.ts', '.storybook/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
]);
