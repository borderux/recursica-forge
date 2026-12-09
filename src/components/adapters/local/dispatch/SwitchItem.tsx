/**
 * SwitchItem Component Adapter
 *
 * SwitchItem represents a Switch with a label, configured in the Forge.
 * It wraps the Switch component.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { type SwitchProps } from './Switch'

import type { LibrarySpecificProps } from '../../../registry/types'

export type SwitchItemProps = SwitchProps & {
  label?: React.ReactNode
} & LibrarySpecificProps

export function SwitchItem(props: SwitchItemProps) {
  const Component = useComponent('SwitchItem')

  // Fallback behavior if component not found

  return (
    <Suspense fallback={null}>
      <Component {...props} />
    </Suspense>
  )
}
