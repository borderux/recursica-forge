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

  // Backlog: rules the existing code breaks hundreds of times. They warn while it is cleaned up;
  // delete each line once its warnings reach zero, so the rule is an error again.
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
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
