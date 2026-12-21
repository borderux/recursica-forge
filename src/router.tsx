import React from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from './modules/app/Layout'
import { NotFoundPage } from './modules/app/NotFoundPage'
import { AuthCallbackPage } from './modules/app/AuthCallbackPage'
import { RouteErrorScreen } from './modules/app/FatalErrorScreen'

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
      errorElement: <RouteErrorScreen />,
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
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  },
)

export function AppRouter() {
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />
}
