/**
 * UiKitContext
 *
 * Keeps track of which UI library shell to render. Mantine is the only kit; which Mantine
 * adapter renders (local or the published package) is chosen in registry/activeAdapter.ts.
 */
import { createContext, useContext } from 'react'

export type UiKit = 'mantine'

export type UiKitContextValue = {
  kit: UiKit
  setKit: (kit: UiKit) => void
}

export const UiKitContext = createContext<UiKitContextValue | undefined>(undefined)

export function useUiKit(): UiKitContextValue {
  const ctx = useContext(UiKitContext)
  if (!ctx) throw new Error('useUiKit must be used within UiKitProvider')
  return ctx
}
