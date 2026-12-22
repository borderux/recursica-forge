/**
 * Textarea Component Adapter
 *
 * Unified Textarea component that renders the appropriate library implementation
 * based on the current UI kit selection.
 * Composes Label and AssistiveElement internally.
 * Cloned from TextField, adapted for multi-line text input (no icons).
 */

import { Suspense, useState } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type TextareaProps = {
  value?: string
  defaultValue?: string
  onChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void
  onKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
  onBlur?: (event: React.FocusEvent<HTMLTextAreaElement>) => void
  onClick?: (event: React.MouseEvent<HTMLDivElement | HTMLTextAreaElement>) => void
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
  autoFocus?: boolean
  readOnly?: boolean
  disableTopBottomMargin?: boolean
  editIcon?: React.ReactNode | boolean
  editIconGap?: string | number
  leadingIcon?: React.ReactNode
  trailingIcon?: React.ReactNode
} & LibrarySpecificProps

export function Textarea({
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
  autoFocus,
  readOnly,
  disableTopBottomMargin = false,
  editIcon,
  leadingIcon,
  trailingIcon,
  mantine,
}: TextareaProps) {
  const Component = useComponent('Textarea')

  // Generate unique ID if not provided
  const [inputId] = useState(() => id || `textarea-${Math.random().toString(36).slice(2, 11)}`)
  const labelId = `${inputId}-label`
  const helpId = helpText ? `${inputId}-help` : undefined
  const errorId = errorText ? `${inputId}-error` : undefined

  // Get top-bottom-margin from layout variant
  const topBottomMarginVar = buildComponentCssVarPath(
    'Textarea',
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
          autoFocus={autoFocus}
          readOnly={readOnly}
          editIcon={editIcon}
          leadingIcon={leadingIcon}
          trailingIcon={trailingIcon}
          className={className}
          style={style}
          mantine={mantine}
        />
      </Suspense>
    </div>
  )
}
