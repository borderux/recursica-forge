/**
 * RadioButtonGroup Component Adapter
 *
 * Groups RadioButtonItems together and owns their selection: `value` lists the selected item, and each item
 * inside identifies itself by its own `value` (see common/selectionGroup.ts). Label and
 * assistive text are composed by the kit's RadioButtonGroup.
 */

import { Suspense, useState } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { SelectionGroupContext } from '../../common/selectionGroup'
import type { RadioButtonGroupProps as CommonRadioButtonGroupProps } from '../../common/RadioButtonGroup'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type RadioButtonGroupProps = {
    children?: React.ReactNode
    label?: string
    description?: React.ReactNode
    helpText?: string
    errorText?: string
    required?: boolean
    optional?: boolean
    padding?: string // CSS var or token
    itemGap?: string // CSS var or token
    orientation?: 'horizontal' | 'vertical'
    layout?: string  // accepts custom layout variant names
    layer?: ComponentLayer
    labelAlign?: 'left' | 'right'
    labelSize?: 'default' | 'small'
    className?: string
    style?: React.CSSProperties
} & Pick<CommonRadioButtonGroupProps, 'value' | 'onChange'> & LibrarySpecificProps

export function RadioButtonGroup(props: RadioButtonGroupProps) {
    const Component = useComponent('RadioButtonGroup')

    const {
        value,
        onChange,
        label,
        helpText,
        errorText,
        required = false,
        optional = false,
        layout = 'stacked',
        layer = 'layer-0',
        labelAlign = 'left',
        labelSize,
        className,
        style,
        children,
        ...restProps
    } = props

    // Generate unique ID for accessibility
    const [groupId] = useState(() => `radio-button-group-${Math.random().toString(36).substr(2, 9)}`)
    const labelId = `${groupId}-label`
    const helpId = helpText ? `${groupId}-help` : undefined
    const errorId = errorText ? `${groupId}-error` : undefined

    return (
        <Suspense fallback={null}>
            <Component
                {...restProps}
                label={label}
                helpText={helpText}
                errorText={errorText}
                required={required}
                optional={optional}
                layout={layout}
                layer={layer}
                labelAlign={labelAlign}
                labelSize={labelSize}
                groupId={groupId}
                labelId={labelId}
                helpId={helpId}
                errorId={errorId}
                className={className}
                style={style}
            >
                <SelectionGroupContext.Provider value={{ group: 'RadioButtonGroup', value, onChange }}>
                    {children}
                </SelectionGroupContext.Provider>
            </Component>
        </Suspense>
    )
}
