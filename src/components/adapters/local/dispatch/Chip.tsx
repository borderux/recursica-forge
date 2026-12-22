/**
 * Chip Component Adapter
 *
 * Unified Chip component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import { getComponentLevelCssVar } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar } from '../../../../core/css/readCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type ChipProps = {
  children?: React.ReactNode
  // The four legacy names, plus any custom selection-state variant created in the editor.
  variant?: 'unselected' | 'selected' | 'error' | 'error-selected' | (string & {})
  size?: 'default' | 'small'
  layer?: ComponentLayer
  elevation?: string // e.g., "elevation-0", "elevation-1", etc.
  onClick?: (e: React.MouseEvent) => void
  onDelete?: (e: React.MouseEvent) => void
  deletable?: boolean
  className?: string
  style?: React.CSSProperties
  icon?: React.ReactNode
} & LibrarySpecificProps

export function Chip({
  children,
  variant = 'unselected',
  size = 'default',
  layer = 'layer-0',
  elevation,
  onClick,
  onDelete,
  deletable = false,
  className,
  style,
  icon,
  mantine,
}: ChipProps) {
  const Component = useComponent('Chip')

  // Get elevation from CSS vars if not provided as props
  const elevationVar = getComponentLevelCssVar('Chip', 'elevation')

  // Reactively read elevation from CSS variable
  useCssVarsRevision()
  const elevationFromVar = parseElevationValue(readCssVar(elevationVar))

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  // Map unified props to library-specific props
  const libraryProps = mapChipProps({
    variant,
    size,
    layer,
    elevation: componentElevation,
    onClick,
    onDelete,
    deletable,
    className,
    style,
    icon,
    mantine,
  })

  return (
    <Suspense fallback={<span />}>
      <Component {...libraryProps}>{children}</Component>
    </Suspense>
  )
}

function mapChipProps(
  props: ChipProps & { elevation?: string },
): ChipProps & { elevation?: string } {
  const { mantine, ...rest } = props

  const baseProps: ChipProps & { elevation?: string } = {
    ...rest,
  }

  return {
    ...baseProps,
    ...(mantine && { mantine }),
  }
}
