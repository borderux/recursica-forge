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
    // @eslint-react reimplements the official hooks rules. The official plugin owns them:
    // it runs the React Compiler's analysis, and @eslint-react's static-components rule
    // misreads every adapter's `const Component = useComponent(...)` registry lookup as a
    // component created during render.
    rules: {
      '@eslint-react/error-boundaries': 'off',
      '@eslint-react/exhaustive-deps': 'off',
      '@eslint-react/purity': 'off',
      '@eslint-react/rules-of-hooks': 'off',
      '@eslint-react/set-state-in-effect': 'off',
      '@eslint-react/set-state-in-render': 'off',
      '@eslint-react/static-components': 'off',
      '@eslint-react/unsupported-syntax': 'off',
      '@eslint-react/use-memo': 'off',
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

  // Last, so it switches off every formatting rule above; Prettier owns formatting.
  prettier,
])
