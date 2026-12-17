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

initFocusModality()

// Initialize component registries
import './components/registry/local'
import './components/registry/mantine'

// Initialize CSS variable audit utility (available in console as window.auditCssVars)
if (import.meta.env.DEV) {
  void import('./core/utils/runCssVarAudit')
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
    const reason: unknown = event.reason
    const message =
      typeof reason === 'object' &&
      reason !== null &&
      'message' in reason &&
      typeof reason.message === 'string'
        ? reason.message
        : ''
    if (message.includes('message channel closed') || message.includes('asynchronous response')) {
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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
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
  </React.StrictMode>,
)
