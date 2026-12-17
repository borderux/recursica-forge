/**
 * VarsContext (thin wrapper around core store)
 * Exposes tokens, theme, uikit, palettes plus setters and resetAll.
 * CSS variables are computed and applied inside the core store.
 */
import { createContext, useContext } from 'react'
import type { JsonLike } from '../../core/resolvers/tokens'
import type { StructuralMetadata } from '../../core/store/structuralMetadata'

// Import PaletteStore type from varsStore to ensure consistency
type PaletteStore = {
  opacity: Record<
    'disabled' | 'overlay' | 'text-high' | 'text-low',
    { token: string; value: number }
  >
  dynamic: Array<{ key: string; title: string; defaultLevel: number; initialFamily?: string }>
  primaryLevels?: Record<string, string>
}

export type ResolvedTheme = { light: Record<string, string>; dark: Record<string, string> }

export type VarsContextValue = {
  tokens: JsonLike
  setTokens: (next: JsonLike) => void
  updateToken: (tokenName: string, value: string | number) => void
  theme: JsonLike
  setTheme: (next: JsonLike) => void
  uikit: JsonLike
  setUiKit: (next: JsonLike) => void
  resolvedTheme: ResolvedTheme
  palettes: PaletteStore
  setPalettes: (next: PaletteStore) => void
  elevation: import('../../core/store/varsStore').ElevationState
  setElevation: (next: import('../../core/store/varsStore').ElevationState) => void
  updateElevation: (
    mutator: (
      prev: import('../../core/store/varsStore').ElevationState,
    ) => import('../../core/store/varsStore').ElevationState,
  ) => void
  /** Read-only structural metadata — what keys/palettes/layers exist */
  structure: StructuralMetadata | null
  resetAll: (toOriginal?: boolean) => void
  recomputeAndApplyAll: () => void
  undo: () => boolean
  redo: () => boolean
}

export const VarsContext = createContext<VarsContextValue | undefined>(undefined)

/** Like useVars, but returns undefined outside a VarsProvider instead of throwing. */
export function useOptionalVars(): VarsContextValue | undefined {
  return useContext(VarsContext)
}

export function useVars(): VarsContextValue {
  const ctx = useContext(VarsContext)
  if (!ctx) throw new Error('useVars must be used within VarsProvider')
  return ctx
}
