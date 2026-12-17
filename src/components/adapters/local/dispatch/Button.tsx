/**
 * Button Component Adapter
 *
 * Unified Button component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import React, { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar } from '../../../../core/css/readCssVar'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'
import type { ButtonProps as CommonButtonProps } from '../../common/Button'

export type ButtonProps = {
  children?: React.ReactNode
  variant?: CommonButtonProps['variant']
  size?: 'default' | 'small'
  layer?: ComponentLayer
  elevation?: string // e.g., "elevation-0", "elevation-1", etc.
  disabled?: boolean
  onClick?: (e: React.MouseEvent) => void
  type?: 'button' | 'submit' | 'reset'
  className?: string
  style?: React.CSSProperties
  icon?: React.ReactNode
  title?: string
} & LibrarySpecificProps

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => {
  const {
    children,
    variant = 'solid',
    size = 'default',
    layer = 'layer-0',
    elevation,
    disabled = false,
    onClick,
    type = 'button',
    className,
    style,
    icon,
    mantine,
  } = props
  const Component = useComponent('Button')

  // Get elevation from CSS vars if not provided as props
  // These are set by the toolbar and initialized from recursica_ui-kit.json
  const elevationVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'styles',
    variant,
    'properties',
    'elevation',
  )
  const disabledElevationVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'styles',
    variant,
    'properties',
    'disabled-elevation',
  )
  const activeElevationVar = disabled ? disabledElevationVar : elevationVar

  // Reactively read elevation from CSS variable
  useCssVarsRevision()
  const elevationValue = readCssVar(activeElevationVar)
  const elevationFromVar = elevationValue ? parseElevationValue(elevationValue) : undefined

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  // Map unified props to library-specific props
  const libraryProps = mapButtonProps({
    ...props,
    variant,
    size,
    layer,
    elevation: componentElevation,
    disabled,
    onClick,
    type,
    className,
    style,
    icon,
    mantine,
  })

  return (
    <Suspense fallback={<span />}>
      <Component {...libraryProps} ref={ref}>
        {children}
      </Component>
    </Suspense>
  )
})

function mapButtonProps(props: ButtonProps): ButtonProps {
  const { mantine, title, ...rest } = props

  // Base props that work across libraries
  // Include variant, size, layer, and elevation so library adapters can use them
  const baseProps: ButtonProps = {
    ...rest,
    disabled: props.disabled,
    title: title,
  }

  // Library-specific prop mapping
  // This will be handled by the individual library adapters
  // For now, we'll pass through the library-specific props

  return {
    ...baseProps,
    // Mantine-specific
    ...(mantine && { mantine }),
  }
}
