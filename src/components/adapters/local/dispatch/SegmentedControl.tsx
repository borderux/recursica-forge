/**
 * SegmentedControl Component Adapter
 *
 * Unified SegmentedControl component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'

import type { ComponentLayer, LibrarySpecificProps, ComponentName } from '../../../registry/types'
import './SegmentedControl.css'

export type SegmentedControlItem = {
  value: string
  label?: React.ReactNode
  icon?: React.ReactNode
  disabled?: boolean
  tooltip?: string // Tooltip text to show when label is hidden
}

export type SegmentedControlProps = {
  items: SegmentedControlItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  orientation?: 'horizontal' | 'vertical'
  fullWidth?: boolean
  layer?: ComponentLayer
  elevation?: string // e.g., "elevation-0", "elevation-1", etc.
  disabled?: boolean
  showLabel?: boolean // Whether to show labels (default: true)
  componentNameForCssVars?: ComponentName // Component name to use for CSS variables (default: 'SegmentedControl')
  // Optional selection-state variant name for the SegmentedControlItem. Built-in states
  // (selected/unselected) keep the default behavior; any other value is a custom variant whose
  // selected-segment colours resolve generically from variants.selection-states.<name>.
  selectionState?: string
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps

export function SegmentedControl({
  items,
  value,
  defaultValue,
  onChange,
  orientation = 'horizontal',
  fullWidth = false,
  layer = 'layer-0',
  elevation,
  disabled = false,
  showLabel = true,
  componentNameForCssVars = 'SegmentedControl' as ComponentName,
  selectionState,
  className,
  style,
  mantine,
}: SegmentedControlProps) {
  const Component = useComponent('SegmentedControl')

  return (
    <Suspense fallback={<span />}>
      <Component
        items={items}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        orientation={orientation}
        fullWidth={fullWidth}
        layer={layer}
        elevation={elevation}
        disabled={disabled}
        showLabel={showLabel}
        componentNameForCssVars={componentNameForCssVars}
        selectionState={selectionState}
        className={className}
        style={style}
        mantine={mantine}
      />
    </Suspense>
  )
}
