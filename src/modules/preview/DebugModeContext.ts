import { createContext, useContext } from 'react'

export type DebugModeContextValue = {
  debugMode: boolean
  setDebugMode: (value: boolean) => void
}

export const DebugModeContext = createContext<DebugModeContextValue | undefined>(undefined)

export function useDebugMode(): DebugModeContextValue {
  const ctx = useContext(DebugModeContext)
  if (!ctx) throw new Error('useDebugMode must be used within PreviewPage')
  return ctx
}
