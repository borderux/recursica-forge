/**
 * Mantine RadioButtonItem Adapter
 *
 * An item in a Forge RadioButtonGroup is just a plain Radio upstream — there's no separate
 * "item" export. Same underlying real component as RadioButton, and the same `checked`
 * pass-through (see RadioButton's wrapper for the full explanation of why `selected` was
 * renamed to `checked`). `onChange` is still adapted: the real Radio's `onChange` is the
 * native input event, not the `(checked: boolean) => void` Forge declares.
 */

import React from 'react'
import { Radio as MantineRadio } from '@recursica/adapter-mantine-v8'
import type { RadioButtonItemProps, RadioButtonItemWiringProps } from '../../common/RadioButtonItem'
import { useSelectionItem } from '../../common/selectionGroup'
import type { AssertWired } from '../../common/wiringCheck'

export default React.forwardRef<any, RadioButtonItemProps>(function RadioButtonItem({
    value,
    checked,
    onChange,
    disabled,
    label,
    mantine,
}, ref) {
    // Inside a RadioButtonGroup, Mantine's Radio.Group derives checked from `value`.
    const selection = useSelectionItem('RadioButtonItem', 'RadioButtonGroup', { value, checked, onChange })
    return (
        <MantineRadio
            value={selection.inGroup ? selection.value : undefined}
            checked={selection.checked}
            onChange={(event) => selection.onChange(event.currentTarget.checked)}
            disabled={disabled}
            label={label}
            {...mantine}
            ref={ref}
        />
    )
})

// Compile-time only — see RadioButton's wrapper for the full explanation. `onChange` is
// excluded: it's explicitly adapted above, not passed through unchanged. No `Rename` map
// needed anymore — `checked` now matches the real prop name directly.
type _Wiring = AssertWired<
    RadioButtonItemWiringProps,
    typeof MantineRadio,
    'layer' | 'mantine' | 'className' | 'style' | 'onChange'
>
const _wiringCheck: _Wiring = true
