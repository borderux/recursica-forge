/**
 * RadioButton Component Adapter
 * 
 * Unified RadioButton component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type RadioButtonProps = {
    checked: boolean
    onChange: (checked: boolean) => void
    disabled?: boolean
    label?: React.ReactNode
    value?: string
    layer?: ComponentLayer
    className?: string
    style?: React.CSSProperties
} & LibrarySpecificProps

export function RadioButton({
    checked,
    onChange,
    disabled = false,
    label,
    value,
    layer = 'layer-0',
    className,
    style,
    mantine,
}: RadioButtonProps) {
    const Component = useComponent('RadioButton')

    return (
        <Suspense fallback={<span />}>
            <Component
                checked={checked}
                onChange={onChange}
                disabled={disabled}
                label={label}
                value={value}
                layer={layer}
                className={className}
                style={style}
                mantine={mantine}
            />
        </Suspense>
    )
}
