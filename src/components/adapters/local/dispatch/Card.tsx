/**
 * Card Component Adapter
 *
 * Unified Card component that renders the appropriate library implementation
 * based on the current UI kit selection. A Card is a container component with
 * optional header (title), sections, footer, and elevation.
 *
 * The card's container appearance defaults come from recursica_ui-kit.json per-layer
 * properties which reference the brand layer system (one level above the
 * container layer). Users can override these per layer via the toolbar.
 *
 * Uses Mantine's Card component (wrapper around Paper) which supports Card.Section
 * for edge-to-edge content areas.
 */

import { Suspense } from 'react'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import { useComponent } from '../../../hooks/useComponent'
import { getLayerElevationBoxShadow } from '../../../utils/brandCssVars'
import { useThemeMode } from '../../../../modules/theme/ThemeModeContext'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'
import { getCardElevationLayer } from '../../common/Card'

export type CardProps = {
  children?: React.ReactNode
  title?: React.ReactNode
  footer?: React.ReactNode
  layer?: ComponentLayer
  /** The brand layer used for the card's container (one above the container layer) */
  cardLayer?: ComponentLayer
  /** Pre-computed box-shadow from the brand layer system (one layer above container) */
  elevationBoxShadow?: string
  className?: string
  style?: React.CSSProperties
  /** Whether to show a border around the card */
  withBorder?: boolean
  /** Whether the card has section dividers */
  withDividers?: boolean
} & LibrarySpecificProps

export function Card({
  children,
  title,
  footer,
  layer = 'layer-0',
  className,
  style,
  withBorder = true,
  withDividers = true,
  mantine,
}: CardProps) {
  const Component = useComponent('Card')
  const { mode } = useThemeMode()

  // The elevation shadow below is read from CSS vars, so re-render when they change.
  useCssVarsRevision()

  // Card uses the brand layer one level above its container
  const cardLayer = getCardElevationLayer(layer)
  const elevationBoxShadow = getLayerElevationBoxShadow(mode, cardLayer)

  return (
    <Suspense fallback={<div className={className} style={style} />}>
      <Component
        key={mode}
        title={title}
        footer={footer}
        layer={layer}
        cardLayer={cardLayer}
        elevationBoxShadow={elevationBoxShadow}
        withBorder={withBorder}
        withDividers={withDividers}
        className={className}
        style={style}
        mantine={mantine}
      >
        {children}
      </Component>
    </Suspense>
  )
}
