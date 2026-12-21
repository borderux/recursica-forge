import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin'
import { watchToolbarIcons } from './vite-plugins/watch-toolbar-icons.ts'
import { copy404Html } from './vite-plugins/copy-404.ts'
import { copyUIKit } from './vite-plugins/copy-uikit.ts'

// https://vitejs.dev/config/
/** See test.execArgv below. */
const NODE_WEBSTORAGE_OFF = process.allowedNodeEnvironmentFlags.has('--experimental-webstorage')
  ? ['--no-experimental-webstorage']
  : []

export default defineConfig({
  base: '/', // Custom domain, so base is root
  plugins: [react(), vanillaExtractPlugin(), watchToolbarIcons(), copy404Html(), copyUIKit()],
  test: {
    // This is the node/unit run and the CI gate (`npm run test`). Component render tests
    // (src/components/adapters/__tests__/**.test.tsx + App.test.tsx) that mount the real
    // Mantine adapters are EXCLUDED here: rendering them in a
    // headless DOM OOMs the worker. Those run in a REAL browser via `npm run test:browser`
    // (see vitest.browser.config.ts). Logic tests (*.test.ts) run here; some read `document`,
    // so we keep a lightweight DOM environment (happy-dom).
    environment: 'happy-dom',
    // Unit tests never fetch stylesheets (Google Fonts and the like); a <link> reports `load`.
    environmentOptions: {
      happyDOM: {
        settings: { disableCSSFileLoading: true, handleDisabledFileLoadingAsSuccess: true },
      },
    },
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
    testTimeout: 30000,
    // Node 25 enables its own browser-style localStorage global by default. It wins over
    // happy-dom's, and without --localstorage-file it has no setItem, so every test file
    // crashed in vitest.setup.ts. Turn it off in the test workers wherever this Node knows
    // the flag; a Node that doesn't know it would reject it.
    execArgv: NODE_WEBSTORAGE_OFF,
    exclude: [
      ...configDefaults.exclude,
      'src/components/adapters/__tests__/**',
      'src/modules/app/App.test.tsx',
    ],
    coverage: {
      provider: 'v8',
    },
  },
  build: {
    target: 'es2020',
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        minify: {
          compress: { dropConsole: true, dropDebugger: true },
        },
        codeSplitting: {
          groups: [
            { name: 'mantine-core', test: /node_modules[\\/]@mantine[\\/]core[\\/]/ },
            { name: 'mantine-hooks', test: /node_modules[\\/]@mantine[\\/]hooks[\\/]/ },
            { name: 'icons', test: /node_modules[\\/]@phosphor-icons[\\/]/ },
            { name: 'router', test: /node_modules[\\/]react-router(-dom)?[\\/]/ },
          ],
        },
      },
    },
  },
})
