/**
 * RadioButtonItem Component Adapter
 * 
 * RadioButtonItem represents a RadioButton with a label, configured in the Forge.
 * It resolves its checked state from its RadioButtonGroup, or from its own props when
 * standalone (see common/selectionGroup.ts), and wraps the platform-specific implementation.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { useSelectionItem } from '../../common/selectionGroup'
import type { RadioButtonItemProps as CommonRadioButtonItemProps } from '../../common/RadioButtonItem'
import type { RadioButtonProps } from './RadioButton'
import type { LibrarySpecificProps } from '../../../registry/types'

/** What the kit's RadioButtonItem renders: selection already resolved to `checked`/`onChange`. */
export type RadioButtonItemProps = RadioButtonProps & LibrarySpecificProps

export function RadioButtonItem({ value, checked, onChange, ...props }: CommonRadioButtonItemProps) {
    const Component = useComponent('RadioButtonItem')
    const selection = useSelectionItem('RadioButtonItem', 'RadioButtonGroup', { value, checked, onChange })

    return (
        <Suspense fallback={null}>
            <Component
                {...props}
                value={selection.inGroup ? selection.value : undefined}
                checked={selection.checked}
                onChange={selection.onChange}
            />
        </Suspense>
    )
}
