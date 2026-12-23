/**
 * HoverCard Component Adapter
 *
 * Unified HoverCard component that renders the appropriate library implementation
 * based on the current UI kit selection. Shares styling with Popover via
 * the 'hover-card-popover' recursica_ui-kit.json entry.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { getComponentLevelCssVar } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar } from '../../../../core/css/readCssVar'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type HoverCardProps = {
  children?: React.ReactNode
  content?: React.ReactNode
  isOpen?: boolean
  layer?: ComponentLayer
  elevation?: string
  className?: string
  style?: React.CSSProperties
  withBeak?: boolean
  position?: 'top' | 'right' | 'bottom' | 'left'
  zIndex?: number
} & LibrarySpecificProps

export function HoverCard({
  children,
  content,
  isOpen,
  layer = 'layer-1',
  elevation,
  className,
  style,
  withBeak = false,
  position = 'bottom',
  zIndex,
  mantine,
}: HoverCardProps) {
  const Component = useComponent('HoverCard')

  // Get elevation from CSS vars if not provided as props
  const elevationVar = getComponentLevelCssVar('HoverCardPopover', 'elevation')

  useCssVarsRevision()
  const elevationValue = readCssVar(elevationVar)
  const elevationFromVar = elevationValue ? parseElevationValue(elevationValue) : undefined

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  return (
    <Suspense fallback={<span />}>
      <Component
        content={content}
        isOpen={isOpen}
        layer={layer}
        elevation={componentElevation}
        className={className}
        style={style}
        withBeak={withBeak}
        position={position}
        zIndex={zIndex}
        mantine={mantine}
      >
        {children}
      </Component>
    </Suspense>
  )
}
