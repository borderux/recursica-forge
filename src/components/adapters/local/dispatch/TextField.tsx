/**
 * TextField Component Adapter
 *
 * Unified TextField component that renders the appropriate library implementation
 * based on the current UI kit selection.
 * Composes Label and AssistiveElement internally.
 */

import { Suspense, useState } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type TextFieldProps = {
  value?: string | number
  defaultValue?: string | number
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void
  onClick?: (event: React.MouseEvent<HTMLDivElement | HTMLInputElement>) => void
  placeholder?: string
  label?: string
  helpText?: string
  errorText?: string
  leadingIcon?: React.ReactNode
  trailingIcon?: React.ReactNode
  state?: string // accepts custom state variant names
  layout?: string // accepts custom layout variant names
  layer?: ComponentLayer
  minWidth?: number
  required?: boolean
  optional?: boolean
  labelAlign?: 'left' | 'right'
  labelSize?: 'default' | 'small'
  id?: string
  name?: string
  type?: string
  min?: number | string
  max?: number | string
  step?: number | string
  className?: string
  style?: React.CSSProperties
  autoFocus?: boolean
  readOnly?: boolean
  disableTopBottomMargin?: boolean
  editIcon?: React.ReactNode | boolean
  editIconGap?: string | number
  onEditIconClick?: (e: React.MouseEvent) => void
  editIconTitle?: string
} & LibrarySpecificProps

export function TextField({
  value,
  defaultValue,
  onChange,
  onKeyDown,
  onBlur,
  onClick,
  placeholder,
  label,
  helpText,
  errorText,
  leadingIcon,
  trailingIcon,
  state = 'default',
  layout = 'stacked',
  layer = 'layer-0',
  minWidth,
  required = false,
  optional = false,
  labelAlign = 'left',
  labelSize,
  id,
  name,
  type = 'text',
  min,
  max,
  step,
  className,
  style,
  autoFocus,
  readOnly,
  disableTopBottomMargin = false,
  editIcon,
  onEditIconClick,
  editIconTitle,
  mantine,
}: TextFieldProps) {
  const Component = useComponent('TextField')

  // Generate unique ID if not provided
  const [inputId] = useState(() => id || `text-field-${Math.random().toString(36).slice(2, 11)}`)
  const labelId = `${inputId}-label`
  const helpId = helpText ? `${inputId}-help` : undefined
  const errorId = errorText ? `${inputId}-error` : undefined

  // Get top-bottom-margin from layout variant
  const topBottomMarginVar = buildComponentCssVarPath(
    'TextField',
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
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          onClick={onClick}
          placeholder={placeholder}
          label={label}
          helpText={helpText}
          errorText={errorText}
          leadingIcon={leadingIcon}
          trailingIcon={trailingIcon}
          state={state}
          layout={layout}
          layer={layer}
          minWidth={minWidth}
          required={required}
          optional={optional}
          labelAlign={labelAlign}
          labelSize={labelSize}
          id={inputId}
          labelId={labelId}
          helpId={helpId}
          errorId={errorId}
          name={name}
          type={type}
          min={min}
          max={max}
          step={step}
          autoFocus={autoFocus}
          readOnly={readOnly}
          editIcon={editIcon}
          editIconTitle={editIconTitle}
          onEditIconClick={onEditIconClick}
          className={className}
          style={style}
          mantine={mantine}
        />
      </Suspense>
    </div>
  )
}
