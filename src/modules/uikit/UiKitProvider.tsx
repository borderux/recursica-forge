import { useMemo, useState, type ReactNode } from 'react'
import { UiKitContext, type UiKit } from './UiKitContext'

export function UiKitProvider({ children }: { children: ReactNode }) {
  const [kit] = useState<UiKit>('mantine')

  const value = useMemo(() => ({ kit }), [kit])
  return <UiKitContext.Provider value={value}>{children}</UiKitContext.Provider>
}
