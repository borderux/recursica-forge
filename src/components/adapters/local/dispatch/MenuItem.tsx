/**
 * MenuItem Component Adapter
 *
 * Unified MenuItem component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type MenuItemProps = {
  children?: React.ReactNode
  variant?: 'default' | 'hover' | 'selected' | 'focused' | 'disabled'
  layer?: ComponentLayer
  leadingIcon?: React.ReactNode
  leadingIconType?: 'radio' | 'checkbox' | 'icon' | 'none'
  trailingIcon?: React.ReactNode
  supportingText?: string
  selected?: boolean
  /** Custom selection-state name (from the toolbar). Built-ins are `selected`/`unselected`;
   *  any other value renders in the selected/active visual with that state's colours. */
  selectionState?: string
  divider?: 'none' | 'bottom'
  dividerColor?: string
  dividerOpacity?: number
  disabled?: boolean
  onClick?: (e: React.MouseEvent) => void
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps

export function MenuItem({
  children,
  variant = 'default',
  layer = 'layer-0',
  leadingIcon,
  leadingIconType = 'none',
  trailingIcon,
  supportingText,
  selected = false,
  selectionState,
  divider,
  dividerColor,
  dividerOpacity,
  disabled = false,
  onClick,
  className,
  style,
  mantine,
}: MenuItemProps) {
  const Component = useComponent('MenuItem')

  // Determine effective variant based on props
  let effectiveVariant = variant
  if (disabled) {
    effectiveVariant = 'disabled'
  } else if (selected) {
    effectiveVariant = 'selected'
  }

  // Map unified props to library-specific props
  const libraryProps = {
    variant: effectiveVariant,
    layer,
    leadingIcon,
    leadingIconType,
    trailingIcon,
    supportingText,
    selected,
    selectionState,
    divider,
    dividerColor,
    dividerOpacity,
    disabled,
    onClick,
    className,
    style,
    mantine,
  }

  return (
    <Suspense fallback={<span />}>
      <Component {...libraryProps}>{children}</Component>
    </Suspense>
  )
}
