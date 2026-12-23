import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import eslintReact from '@eslint-react/eslint-plugin'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import prettier from 'eslint-config-prettier/flat'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'export', 'public', '**/__screenshots__']),

  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
  },

  // The app: browser code rendered with React.
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      eslintReact.configs['recommended-typescript'],
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    // @eslint-react reimplements the official hooks rules; the official plugin owns them, as it
    // runs the React Compiler's analysis.
    //
    // static-components is off in both. This codebase gets components from lookups that return
    // the same component every render — `useComponent(...)` (memoized per kit) and
    // `iconNameToReactComponent(...)` (a static map) — and the rule reports each one as a
    // component created during render. @eslint-react/no-nested-component-definitions still
    // catches the real mistake: a component defined inline inside another.
    rules: {
      'react-hooks/static-components': 'off',
      '@eslint-react/error-boundaries': 'off',
      '@eslint-react/exhaustive-deps': 'off',
      '@eslint-react/purity': 'off',
      '@eslint-react/rules-of-hooks': 'off',
      '@eslint-react/set-state-in-effect': 'off',
      '@eslint-react/set-state-in-render': 'off',
      '@eslint-react/static-components': 'off',
      '@eslint-react/unsupported-syntax': 'off',
      '@eslint-react/use-memo': 'off',

      // Warnings by default; the codebase is clean of them, so they fail the build.
      'react-hooks/exhaustive-deps': 'error',
      '@eslint-react/jsx-no-children-prop': 'error',
      '@eslint-react/naming-convention-ref-name': 'error',
      '@eslint-react/no-array-index-key': 'error',
      '@eslint-react/no-children-map': 'error',
      '@eslint-react/no-children-to-array': 'error',
      '@eslint-react/no-clone-element': 'error',
      '@eslint-react/no-unnecessary-use-prefix': 'error',
      '@eslint-react/use-state': 'error',
      '@eslint-react/web-api-no-leaked-fetch': 'error',
      '@eslint-react/web-api-no-leaked-timeout': 'error',
    },
  },

  // Rules that need type information. Test files are left out: they are type-checked by
  // tsconfig.test.json, but not linted with these rules.
  // A chosen set rather than the strict-type-checked preset: these catch bugs, where most of the
  // preset is style.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/**/__tests__/**'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // A promise nobody awaits loses its rejection; an async function passed where a plain
      // callback is expected is called without anyone awaiting it.
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      // `any` arriving from JSON.parse or an untyped library, after no-explicit-any removed the
      // ones written by hand.
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      // An object turned into "[object Object]".
      '@typescript-eslint/no-base-to-string': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-deprecated': 'error',
    },
  },

  // App code reports errors through src/core/errors/errorReporter.ts, which shows them on screen,
  // never straight to the console. Three files use the console on purpose: the reporter writes
  // each report there so bug reports capture it, the bug report wraps the console to capture its
  // output, and the dev-only CSS variable audit prints its results there.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/**/*.test.{ts,tsx}',
      'src/**/__tests__/**',
      'src/test-utils/**',
      'src/core/errors/errorReporter.ts',
      'src/modules/app/utils/bugReport.ts',
      'src/core/utils/runCssVarAudit.ts',
    ],
    rules: {
      'no-console': 'error',
    },
  },

  // Tests run with Vitest globals enabled (see vite.config.ts `test.globals`).
  {
    files: ['src/**/*.test.{ts,tsx}', 'src/**/__tests__/**', 'vitest.*.ts'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.vitest },
    },
  },

  // Build config, Vite plugins, and maintenance scripts run in Node.
  {
    files: ['*.{js,ts}', 'vite-plugins/**', 'scripts/**', '.agents/scripts/**'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // Destructuring a prop next to `...rest` keeps it out of `rest`, so it is used. A leading
  // underscore marks a parameter or tuple slot that has to exist for its position.
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          ignoreRestSiblings: true,
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
        },
      ],
    },
  },

  // Last, so it switches off every formatting rule above; Prettier owns formatting.
  prettier,
])
