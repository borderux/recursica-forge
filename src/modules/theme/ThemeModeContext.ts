/**
 * ThemeModeContext
 *
 * The theme mode (light/dark) context and its hook. The provider is in ThemeModeProvider.tsx.
 */
import { createContext, useContext } from 'react'

export type ThemeMode = 'light' | 'dark'

export type ThemeModeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
}

export const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined)

export function useThemeMode(): ThemeModeContextValue {
  const ctx = useContext(ThemeModeContext)
  if (!ctx) {
    throw new Error('useThemeMode must be used within ThemeModeProvider')
  }
  return ctx
}
