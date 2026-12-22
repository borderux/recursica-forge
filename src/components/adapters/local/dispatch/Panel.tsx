/**
 * Panel Component Adapter
 *
 * Unified Panel component that renders the appropriate library implementation
 * based on the current UI kit selection. A Panel is an edge-attached side panel
 * that fills the full height of its container, with optional header, footer,
 * close button, and elevation.
 */

import { Suspense } from 'react'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import { useComponent } from '../../../hooks/useComponent'
import { getComponentLevelCssVar } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar } from '../../../../core/css/readCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type PanelPosition = 'left' | 'right'

export type PanelProps = {
  children?: React.ReactNode
  title?: React.ReactNode
  footer?: React.ReactNode
  position?: PanelPosition
  isOpen?: boolean
  onClose?: () => void
  layer?: ComponentLayer
  elevation?: string
  className?: string
  style?: React.CSSProperties
  /** When true, renders as a fixed overlay panel (full viewport height) */
  overlay?: boolean
  /** Custom width for the panel (e.g., '320px') */
  width?: string
  /** z-index for overlay panels */
  zIndex?: number
} & LibrarySpecificProps

export function Panel({
  children,
  title,
  footer,
  position = 'right',
  isOpen,
  onClose,
  layer = 'layer-0',
  elevation,
  className,
  style,
  overlay = false,
  width,
  zIndex,
  mantine,
}: PanelProps) {
  const Component = useComponent('Panel')

  // Get elevation from CSS vars if not provided as props
  const elevationVar = getComponentLevelCssVar('Panel', 'elevation')

  // Reactively read elevation from CSS variable
  useCssVarsRevision()
  const elevationValue = readCssVar(elevationVar)
  const elevationFromVar = elevationValue ? parseElevationValue(elevationValue) : undefined

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  return (
    <Suspense fallback={<div className={className} style={style} />}>
      <Component
        title={title}
        footer={footer}
        position={position}
        isOpen={isOpen}
        onClose={onClose}
        layer={layer}
        elevation={componentElevation}
        overlay={overlay}
        width={width}
        zIndex={zIndex}
        className={className}
        style={style}
        mantine={mantine}
      >
        {children}
      </Component>
    </Suspense>
  )
}
