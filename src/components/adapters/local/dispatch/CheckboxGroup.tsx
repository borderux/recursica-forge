/**
 * CheckboxGroup Component Adapter
 *
 * Groups CheckboxItems together and owns their selection: `value` lists the checked items, and each item
 * inside identifies itself by its own `value` (see common/selectionGroup.ts). Label and
 * assistive text are composed by the kit's CheckboxGroup.
 */

import { Suspense, useState } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { SelectionGroupContext } from '../../common/selectionGroup'
import type { CheckboxGroupProps as CommonCheckboxGroupProps } from '../../common/CheckboxGroup'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type CheckboxGroupProps = {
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
} & Pick<CommonCheckboxGroupProps, 'value' | 'onChange'> & LibrarySpecificProps

export function CheckboxGroup(props: CheckboxGroupProps) {
    const Component = useComponent('CheckboxGroup')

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
    const [groupId] = useState(() => `checkbox-group-${Math.random().toString(36).substr(2, 9)}`)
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
                <SelectionGroupContext.Provider value={{ group: 'CheckboxGroup', value, onChange }}>
                    {children}
                </SelectionGroupContext.Provider>
            </Component>
        </Suspense>
    )
}
