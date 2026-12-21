import React from 'react'
import ReactDOM from 'react-dom/client'
import { UiKitProvider } from './modules/uikit/UiKitProvider'
import { ThemeModeProvider } from './modules/theme/ThemeModeProvider'
import { VarsProvider } from './modules/vars/VarsProvider'
import { UnifiedThemeProvider } from './components/providers/UnifiedThemeProvider'
import { ComplianceProvider } from './core/compliance/ComplianceProvider'
import { AppRouter } from './router'
import './styles/index.css'
import './styles/theme.css'
import './styles/interactive-states.css'
import { bootstrapTheme } from './core/bootstrap'
import { initFocusModality } from './core/css/focusModality'
import { reportError } from './core/errors/errorReporter'
import { FatalErrorScreen, RootErrorBoundary } from './modules/app/FatalErrorScreen'

initFocusModality()

// Initialize component registries
import './components/registry/local'
import './components/registry/mantine'

// Initialize CSS variable audit utility (available in console as window.auditCssVars)
if (import.meta.env.DEV) {
  void import('./core/utils/runCssVarAudit')
}

// Every uncaught error and rejection is reported on screen, except two messages Chrome raises
// on the page when an extension's message channel closes: they are not Forge's to fix.
function isExtensionNoise(message: string): boolean {
  return message.includes('message channel closed') || message.includes('asynchronous response')
}

window.addEventListener('error', (event) => {
  if (isExtensionNoise(event.message)) {
    event.preventDefault()
    return
  }
  reportError('Unexpected error', event.error ?? event.message)
})

window.addEventListener('unhandledrejection', (event) => {
  const reason: unknown = event.reason
  if (reason instanceof Error && isExtensionNoise(reason.message)) {
    event.preventDefault()
    return
  }
  reportError('Unexpected error', reason)
})

// A chunk that fails to load after a new deploy: reload to pick up the new build.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  window.location.reload()
})

// Initialize theme before React mounts. If it fails the app cannot run: show the error in
// place of the app, then rethrow so it reaches the console and stops this module.
try {
  bootstrapTheme()
} catch (error) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <FatalErrorScreen error={error instanceof Error ? error : new Error(String(error))} />,
  )
  throw error
}

// CSS variables are now seeded and managed by VarsProvider

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <UiKitProvider>
        <ThemeModeProvider>
          <VarsProvider>
            <ComplianceProvider>
              <UnifiedThemeProvider>
                <AppRouter />
              </UnifiedThemeProvider>
            </ComplianceProvider>
          </VarsProvider>
        </ThemeModeProvider>
      </UiKitProvider>
    </RootErrorBoundary>
  </React.StrictMode>,
)
