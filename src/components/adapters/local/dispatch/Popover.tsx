/**
 * Popover Component Adapter
 *
 * Unified Popover component that renders the appropriate library implementation
 * based on the current UI kit selection. Shares styling with HoverCard via
 * the 'hover-card-popover' recursica_ui-kit.json entry.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import { getComponentLevelCssVar } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar } from '../../../../core/css/readCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type PopoverProps = {
  children?: React.ReactNode
  content?: React.ReactNode
  isOpen?: boolean
  onClose?: () => void
  layer?: ComponentLayer
  elevation?: string
  className?: string
  style?: React.CSSProperties
  withBeak?: boolean
  position?: 'top' | 'right' | 'bottom' | 'left'
  zIndex?: number
} & LibrarySpecificProps

export function Popover({
  children,
  content,
  isOpen,
  onClose,
  layer = 'layer-1',
  elevation,
  className,
  style,
  withBeak = false,
  position = 'bottom',
  zIndex,
  mantine,
}: PopoverProps) {
  const Component = useComponent('Popover')

  // Get elevation from CSS vars if not provided as props
  const elevationVar = getComponentLevelCssVar('HoverCardPopover', 'elevation')

  // Reactively read elevation from CSS variable
  useCssVarsRevision()
  const elevationFromVar = parseElevationValue(readCssVar(elevationVar))

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  return (
    <Suspense fallback={<span />}>
      <Component
        content={content}
        isOpen={isOpen}
        onClose={onClose}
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
