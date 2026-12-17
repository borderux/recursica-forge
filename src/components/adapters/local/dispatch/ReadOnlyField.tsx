/**
 * ReadOnlyField Component Adapter
 *
 * Unified ReadOnlyField component that displays read-only text in a form-like structure.
 * Similar to TextField but without input functionality - just displays text.
 * Composes Label internally.
 */

import { Suspense, useId } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type ReadOnlyFieldProps = {
  value?: string | number
  label?: string
  layout?: string // accepts custom layout variant names
  layer?: ComponentLayer
  required?: boolean
  optional?: boolean
  labelAlign?: 'left' | 'right'
  labelSize?: 'default' | 'small'
  editIcon?: React.ReactNode | boolean
  editIconGap?: string | number
  id?: string
  className?: string
  style?: React.CSSProperties
  disableTopBottomMargin?: boolean
} & LibrarySpecificProps

export function ReadOnlyField({
  value,
  label,
  layout = 'stacked',
  layer = 'layer-0',
  required = false,
  optional = false,
  labelAlign = 'left',
  labelSize,
  editIcon,
  editIconGap,
  id,
  className,
  style,
  disableTopBottomMargin = false,
  mantine,
}: ReadOnlyFieldProps) {
  const Component = useComponent('ReadOnlyField')

  // Generate unique ID if not provided
  const generatedId = useId()
  const fieldId = id || `read-only-field-${generatedId}`
  const labelId = `${fieldId}-label`

  // Get top-bottom-margin from layout variant
  const topBottomMarginVar = buildComponentCssVarPath(
    'ReadOnlyField',
    'variants',
    'layouts',
    layout,
    'properties',
    'top-bottom-margin',
  )

  if (!Component) {
    return null
  }

  // Render library-specific component
  return (
    <div
      style={{
        marginTop: disableTopBottomMargin ? 0 : `var(${topBottomMarginVar})`,
        marginBottom: disableTopBottomMargin ? 0 : `var(${topBottomMarginVar})`,
      }}
    >
      <Suspense fallback={<span />}>
        <Component
          value={value}
          label={label}
          layout={layout}
          layer={layer}
          required={required}
          optional={optional}
          labelAlign={labelAlign}
          labelSize={labelSize}
          editIcon={editIcon}
          editIconGap={editIconGap}
          id={fieldId}
          labelId={labelId}
          className={className}
          style={style}
          mantine={mantine}
        />
      </Suspense>
    </div>
  )
}
