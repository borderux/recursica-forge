import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { Layout } from './modules/app/Layout'
import { NotFoundPage } from './modules/app/NotFoundPage'
import { AuthCallbackPage } from './modules/app/AuthCallbackPage'
import { UiKitProvider } from './modules/uikit/UiKitContext'
import { ThemeModeProvider } from './modules/theme/ThemeModeContext'
import { VarsProvider } from './modules/vars/VarsContext'
import { UnifiedThemeProvider } from './components/providers/UnifiedThemeProvider'
import { ComplianceProvider } from './core/compliance/ComplianceContext'
import './styles/index.css'
import './styles/theme.css.ts'
import './styles/interactive-states.css'
import { bootstrapTheme } from './core/bootstrap'
import { initFocusModality } from './core/css/focusModality'

initFocusModality()

// Lazy load pages to split code chunks
const PalettesPage = React.lazy(() => import('./modules/palettes/PalettesPage'))
const CorePropertiesPage = React.lazy(() => import('./modules/core/CorePropertiesPage'))
const TypeAndBreakpointsPage = React.lazy(
  () => import('./modules/breakpoints/TypeAndBreakpointsPage'),
)
const BreakpointWindowPage = React.lazy(() => import('./modules/breakpoints/BreakpointWindowPage'))
const PreviewPage = React.lazy(() => import('./modules/preview/PreviewPage'))
const ComponentDetailPage = React.lazy(() => import('./modules/preview/ComponentDetailPage'))
const TokensPage = React.lazy(() => import('./modules/tokens/TokensPage'))
const LayersPage = React.lazy(() => import('./modules/layers/LayersPage'))
const ElevationsPage = React.lazy(() => import('./modules/elevation/ElevationsPage'))
const ThemePage = React.lazy(() => import('./modules/theme/ThemePage'))
const DimensionsPage = React.lazy(() => import('./modules/dimensions/DimensionsPage'))
const StatesPage = React.lazy(() => import('./modules/theme/StatesPage'))
const CompliancePage = React.lazy(() => import('./modules/compliance/CompliancePage'))

const RandomizerResultsPage = import.meta.env.DEV
  ? React.lazy(() =>
      import('./modules/dev/RandomizerResults').then((m) => ({ default: m.RandomizerResults })),
    )
  : null

// Initialize component registries
import './components/registry/local'
import './components/registry/mantine'

// Initialize CSS variable audit utility (available in console as window.auditCssVars)
if (import.meta.env.DEV) {
  import('./core/utils/runCssVarAudit')
}

// Suppress harmless browser extension errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    // Suppress Chrome extension async response errors (harmless)
    if (
      event.message?.includes('message channel closed') ||
      event.message?.includes('asynchronous response')
    ) {
      event.preventDefault()
      return false
    }
  })

  // Also catch unhandled promise rejections from extensions
  window.addEventListener('unhandledrejection', (event) => {
    if (
      event.reason?.message?.includes('message channel closed') ||
      event.reason?.message?.includes('asynchronous response')
    ) {
      event.preventDefault()
    }
  })

  // Handle Vite chunk load errors gracefully (e.g. after a new deploy)
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    window.location.reload()
  })
}

// Initialize theme before React mounts
bootstrapTheme()

// CSS variables are now seeded and managed by VarsProvider

const router = createBrowserRouter(
  [
    {
      path: '/breakpoint-window/:name',
      element: (
        <React.Suspense fallback={null}>
          <BreakpointWindowPage />
        </React.Suspense>
      ),
    },
    {
      element: <Layout />,
      children: [
        { path: '/', element: <Navigate to="/tokens" replace /> },
        { path: '/tokens', element: <TokensPage /> },
        { path: '/tokens/font', element: <TokensPage /> },
        { path: '/tokens/opacity', element: <TokensPage /> },
        {
          path: '/components',
          element: <PreviewPage />,
          children: [
            { index: true, element: <Navigate to="/components/accordion" replace /> },
            { path: 'popover', element: <Navigate to="/components/hover-card" replace /> },
            { path: ':componentName', element: <ComponentDetailPage /> },
          ],
        },
        { path: '/uikit', element: <Navigate to="/components" replace /> },
        { path: '/palettes', element: <Navigate to="/theme/palettes" replace /> },
        { path: '/type', element: <Navigate to="/theme/type" replace /> },
        { path: '/layers', element: <Navigate to="/theme/layers" replace /> },
        { path: '/elevation', element: <Navigate to="/theme/elevations" replace /> },
        { path: '/auth/callback', element: <AuthCallbackPage /> },
        {
          path: '/theme',
          element: <ThemePage />,
          children: [
            { path: '', element: <Navigate to="/theme/core-properties" replace /> },
            { path: 'core-properties', element: <CorePropertiesPage /> },
            { path: 'type', element: <TypeAndBreakpointsPage /> },
            { path: 'palettes', element: <PalettesPage /> },
            { path: 'elevations', element: <ElevationsPage /> },
            { path: 'layers', element: <LayersPage /> },
            { path: 'dimensions', element: <DimensionsPage /> },
            { path: 'breakpoints', element: <Navigate to="/theme/type" replace /> },
            { path: 'states', element: <StatesPage /> },
            { path: 'compliance', element: <CompliancePage /> },
          ],
        },
        {
          path: '/random',
          element: <Navigate to="/tokens" state={{ showRandom: true }} replace />,
        },
        { path: '*', element: <NotFoundPage /> },

        ...(import.meta.env.DEV && RandomizerResultsPage
          ? [
              {
                path: '/dev/random',
                element: (
                  <React.Suspense fallback={null}>
                    <RandomizerResultsPage />
                  </React.Suspense>
                ),
              },
            ]
          : []),
      ],
    },
  ],
  {
    future: {
      v7_startTransition: true,
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  } as any,
)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <UiKitProvider>
      <ThemeModeProvider>
        <VarsProvider>
          <ComplianceProvider>
            <UnifiedThemeProvider>
              <RouterProvider router={router} future={{ v7_startTransition: true }} />
            </UnifiedThemeProvider>
          </ComplianceProvider>
        </VarsProvider>
      </ThemeModeProvider>
    </UiKitProvider>
  </React.StrictMode>,
)
