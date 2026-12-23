/**
 * DatePicker Component Adapter
 *
 * Unified DatePicker component that renders the appropriate library implementation
 * based on the current UI kit selection.
 * Composes Label, AssistiveElement, and a calendar popover internally.
 * The input portion is cloned from the TextField adapter.
 */

import { Suspense, useState } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type DatePickerProps = {
  value?: Date | null
  defaultValue?: Date | null
  onChange?: (date: Date | null) => void
  placeholder?: string
  label?: string
  helpText?: string
  errorText?: string
  state?: string // accepts custom state variant names
  layout?: string // accepts custom layout variant names
  layer?: ComponentLayer
  required?: boolean
  optional?: boolean
  labelAlign?: 'left' | 'right'
  labelSize?: 'default' | 'small'
  id?: string
  name?: string
  className?: string
  style?: React.CSSProperties
  readOnly?: boolean
  disableTopBottomMargin?: boolean
  dateFormat?: string // e.g., 'MM / DD / YY'
} & LibrarySpecificProps

export function DatePicker({
  value,
  defaultValue,
  onChange,
  placeholder = 'MM / DD / YY',
  label,
  helpText,
  errorText,
  state = 'default',
  layout = 'stacked',
  layer = 'layer-0',
  required = false,
  optional = false,
  labelAlign = 'left',
  labelSize,
  id,
  name,
  className,
  style,
  readOnly,
  disableTopBottomMargin = false,
  dateFormat,
  mantine,
}: DatePickerProps) {
  const Component = useComponent('DatePicker')

  // Generate unique ID if not provided
  const [inputId] = useState(() => id || `date-picker-${Math.random().toString(36).slice(2, 11)}`)
  const labelId = `${inputId}-label`
  const helpId = helpText ? `${inputId}-help` : undefined
  const errorId = errorText ? `${inputId}-error` : undefined

  // Get top-bottom-margin from layout variant
  const topBottomMarginVar = buildComponentCssVarPath(
    'DatePicker',
    'variants',
    'layouts',
    layout,
    'properties',
    'top-bottom-margin',
  )

  // If no library component is available, render fallback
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
          defaultValue={defaultValue}
          onChange={onChange}
          placeholder={placeholder}
          label={label}
          helpText={helpText}
          errorText={errorText}
          state={state}
          layout={layout}
          layer={layer}
          required={required}
          optional={optional}
          labelAlign={labelAlign}
          labelSize={labelSize}
          id={inputId}
          labelId={labelId}
          helpId={helpId}
          errorId={errorId}
          name={name}
          readOnly={readOnly}
          dateFormat={dateFormat}
          className={className}
          style={style}
          mantine={mantine}
        />
      </Suspense>
    </div>
  )
}
