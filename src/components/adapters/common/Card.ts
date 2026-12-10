/**
 * Card — common types
 *
 * Single source of truth for the Card prop vocabulary, shared by the dispatcher
 * (`adapters/Card.tsx`) and the per-library wrapper (`adapters/mantine/Card`).
 */

import type { ComponentLayer, LibrarySpecificProps } from '../../registry/types'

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

/** The four layers available in the system */
const LAYERS: ComponentLayer[] = ['layer-0', 'layer-1', 'layer-2', 'layer-3']

/** Given a container layer, return the next layer up (capped at layer-3) */
export function getCardElevationLayer(containerLayer: ComponentLayer): ComponentLayer {
  const idx = LAYERS.indexOf(containerLayer)
  return LAYERS[Math.min(idx + 1, LAYERS.length - 1)]
}
