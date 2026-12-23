/**
 * Dropdown Component Adapter
 *
 * Unified Dropdown component that renders the appropriate library implementation
 * based on the current UI kit selection.
 * Composes Label and AssistiveElement internally.
 */

import { Suspense, useState } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type DropdownItem = {
  value: string
  label?: React.ReactNode
  disabled?: boolean
  icon?: React.ReactNode
  leadingIcon?: React.ReactNode
  leadingIconType?: 'none' | 'icon' | 'radio' | 'checkbox'
  trailingIcon?: React.ReactNode
  supportingText?: string
  divider?: 'none' | 'bottom'
}

export type DropdownProps = {
  items: DropdownItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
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
  maxHeight?: number
  id?: string
  className?: string
  style?: React.CSSProperties
  disableTopBottomMargin?: boolean
  zIndex?: number
  disabled?: boolean
  editIcon?: React.ReactNode
  onEditIconClick?: (e: React.MouseEvent) => void
  editIconTitle?: string
} & LibrarySpecificProps

export function Dropdown({
  items,
  value: controlledValue,
  defaultValue,
  onChange,
  placeholder = 'Select option...',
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
  maxHeight,
  id,
  className,
  style,
  disableTopBottomMargin = false,
  zIndex,
  disabled,
  editIcon,
  onEditIconClick,
  editIconTitle,
  mantine,
}: DropdownProps) {
  const Component = useComponent('Dropdown')

  // Generate unique ID if not provided
  const [dropdownId] = useState(() => id || `dropdown-${Math.random().toString(36).slice(2, 11)}`)
  const labelId = `${dropdownId}-label`
  const helpId = helpText ? `${dropdownId}-help` : undefined
  const errorId = errorText ? `${dropdownId}-error` : undefined

  // Internal state for uncontrolled usage
  const [internalValue, setInternalValue] = useState(defaultValue || '')
  const currentValue = controlledValue !== undefined ? controlledValue : internalValue

  const handleSelect = (newValue: string) => {
    if (controlledValue === undefined) {
      setInternalValue(newValue)
    }
    onChange?.(newValue)
  }

  const topBottomMarginVar = buildComponentCssVarPath(
    'Dropdown',
    'variants',
    'layouts',
    layout,
    'properties',
    'top-bottom-margin',
  )

  return (
    <div
      style={{
        marginTop: disableTopBottomMargin ? 0 : `var(${topBottomMarginVar})`,
        marginBottom: disableTopBottomMargin ? 0 : `var(${topBottomMarginVar})`,
      }}
    >
      <Suspense fallback={<span />}>
        <Component
          items={items}
          value={currentValue}
          onChange={handleSelect}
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
          maxHeight={maxHeight}
          id={dropdownId}
          labelId={labelId}
          helpId={helpId}
          errorId={errorId}
          className={className}
          style={style}
          zIndex={zIndex}
          disabled={disabled}
          editIcon={editIcon}
          onEditIconClick={onEditIconClick}
          editIconTitle={editIconTitle}
          mantine={mantine}
        />
      </Suspense>
    </div>
  )
}
