import { useMemo, useState, type ReactNode } from 'react'
import { UiKitContext, type UiKit } from './UiKitContext'

export function UiKitProvider({ children }: { children: ReactNode }) {
  const [kit] = useState<UiKit>('mantine')
  const setKit = (_next: UiKit) => {}

  const value = useMemo(() => ({ kit, setKit }), [kit])
  return <UiKitContext.Provider value={value}>{children}</UiKitContext.Provider>
}
