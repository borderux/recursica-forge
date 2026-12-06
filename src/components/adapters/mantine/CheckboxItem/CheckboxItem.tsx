/**
 * Mantine CheckboxItem Adapter
 *
 * An item in a Forge CheckboxGroup is just a plain Checkbox upstream — there's no separate
 * "item" export. Same underlying real component, and the exact same bug already fixed on
 * `mantine/Checkbox/Checkbox.tsx`: the real Checkbox's `onChange` fires a native
 * `ChangeEvent<HTMLInputElement>`, not the `(checked: boolean) => void` Forge declares.
 * Adapted here the same way.
 */

import React from 'react'
import { Checkbox as MantineCheckbox } from '@recursica/adapter-mantine-v8'
import type { CheckboxItemProps, CheckboxItemWiringProps } from '../../common/CheckboxItem'
import { useSelectionItem } from '../../common/selectionGroup'
import type { AssertWired } from '../../common/wiringCheck'

export default React.forwardRef<any, CheckboxItemProps>(function CheckboxItem({
    value,
    checked,
    onChange,
    indeterminate,
    disabled,
    label,
    mantine,
}, ref) {
    // Inside a CheckboxGroup, Mantine's Checkbox.Group derives checked from `value`.
    const selection = useSelectionItem('CheckboxItem', 'CheckboxGroup', { value, checked, onChange })
    return (
        <MantineCheckbox
            value={selection.inGroup ? selection.value : undefined}
            checked={selection.checked}
            indeterminate={indeterminate}
            onChange={(event) => selection.onChange(event.currentTarget.checked)}
            disabled={disabled}
            label={label}
            {...mantine}
            ref={ref}
        />
    )
})

// Compile-time only — see Checkbox's wrapper for the full explanation. `onChange` is
// excluded: it's explicitly adapted above (event -> boolean), not passed through unchanged.
type _Wiring = AssertWired<
    CheckboxItemWiringProps,
    typeof MantineCheckbox,
    'layer' | 'mantine' | 'className' | 'style' | 'onChange'
>
const _wiringCheck: _Wiring = true
