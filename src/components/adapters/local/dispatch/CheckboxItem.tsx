/**
 * CheckboxItem Component Adapter
 * 
 * CheckboxItem represents a Checkbox with a label, configured in the Forge.
 * It resolves its checked state from its CheckboxGroup, or from its own props when
 * standalone (see common/selectionGroup.ts), and wraps the platform-specific implementation.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { useSelectionItem } from '../../common/selectionGroup'
import type { CheckboxItemProps as CommonCheckboxItemProps } from '../../common/CheckboxItem'
import type { CheckboxProps } from './Checkbox'
import type { LibrarySpecificProps } from '../../../registry/types'

/** What the kit's CheckboxItem renders: selection already resolved to `checked`/`onChange`. */
export type CheckboxItemProps = CheckboxProps & LibrarySpecificProps

export function CheckboxItem({ value, checked, onChange, ...props }: CommonCheckboxItemProps) {
  const Component = useComponent('CheckboxItem')
  const selection = useSelectionItem('CheckboxItem', 'CheckboxGroup', { value, checked, onChange })

  return (
    <Suspense fallback={null}>
      <Component {...props} checked={selection.checked} onChange={selection.onChange} />
    </Suspense>
  )
}
