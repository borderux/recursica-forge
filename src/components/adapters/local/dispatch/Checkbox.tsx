/**
 * Checkbox Component Adapter
 *
 * Unified Checkbox component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type CheckboxProps = {
  checked: boolean
  indeterminate?: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  label?: React.ReactNode
  layer?: ComponentLayer
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps

export function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  disabled = false,
  label,
  layer = 'layer-0',
  className,
  style,
  mantine,
}: CheckboxProps) {
  const Component = useComponent('Checkbox')

  return (
    <Suspense fallback={<span />}>
      <Component
        checked={checked}
        indeterminate={indeterminate}
        onChange={onChange}
        disabled={disabled}
        label={label}
        layer={layer}
        className={className}
        style={style}
        mantine={mantine}
      />
    </Suspense>
  )
}
