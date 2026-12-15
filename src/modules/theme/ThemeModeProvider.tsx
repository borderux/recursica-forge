/**
 * ThemeModeProvider
 *
 * Provides global theme mode (light/dark) state management with localStorage persistence.
 */
import { useState, useMemo, useCallback, type ReactNode, useEffect } from 'react'
import { getVarsStore } from '../../core/store/varsStore'
import { ThemeModeContext, type ThemeMode } from './ThemeModeContext'

const THEME_MODE_STORAGE_KEY = 'recursica_theme_mode'

function readSavedMode(): ThemeMode {
  const saved =
    typeof window !== 'undefined'
      ? (localStorage.getItem(THEME_MODE_STORAGE_KEY) as ThemeMode | null)
      : null
  return saved ?? 'light'
}

/**
 * Switches the varsStore to the mode (regenerating CSS vars) and sets the data attributes on the
 * html element for CSS targeting. Runs before the re-render, so render-time reads of the
 * attribute and the CSS vars already see the new mode.
 */
function applyMode(next: ThemeMode) {
  getVarsStore().switchMode(next)
  document.documentElement.setAttribute('data-theme-mode', next)
  document.documentElement.setAttribute('data-recursica-theme', next)
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(readSavedMode)

  const changeMode = useCallback((next: ThemeMode) => {
    setMode(next)
    localStorage.setItem(THEME_MODE_STORAGE_KEY, next)
    applyMode(next)
    // Close all open pickers, overlays, and panels when switching modes
    window.dispatchEvent(new CustomEvent('closeAllPickersAndPanels'))
  }, [])

  // Sync varsStore mode on mount and set data attributes
  useEffect(() => {
    applyMode(readSavedMode())
    // Ensure data-recursica-layer is set to 0 (always 0 on root)
    if (!document.documentElement.hasAttribute('data-recursica-layer')) {
      document.documentElement.setAttribute('data-recursica-layer', '0')
    }

    // Listen for global reset to ensure we always fall back to light mode on factory reset
    const handleThemeReset = () => {
      changeMode('light')
    }
    window.addEventListener('themeReset', handleThemeReset)

    return () => {
      window.removeEventListener('themeReset', handleThemeReset)
    }
  }, [changeMode])

  const value = useMemo(() => ({ mode, setMode: changeMode }), [mode, changeMode])
  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>
}
