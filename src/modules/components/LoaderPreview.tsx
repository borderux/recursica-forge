import type { ComponentLayer } from '../../components/registry/types'
/**
 * Loader Preview Component
 *
 * Shows all three loader types (oval, bars, dots) at each size (small, default, large)
 * in the component detail preview, with properly styled H2 headings.
 * The Mantine implementation renders all sizes internally, so we just render the
 * loader once. The H2 headings are rendered by the component itself.
 */

import { Loader } from '../../components/adapters/Loader'
import type { LoaderProps } from '../../components/adapters/common/Loader'
import { h2Style } from './typographyStyles'

interface LoaderPreviewProps {
  selectedVariants: Record<string, string>
  selectedLayer: ComponentLayer
  componentElevation?: string
}

function toLoaderSize(size: string): NonNullable<LoaderProps['size']> {
  if (size === 'small' || size === 'default' || size === 'large') return size
  throw new Error(`Unknown Loader size "${size}": expected small, default or large`)
}

export default function LoaderPreview({ selectedVariants }: LoaderPreviewProps) {
  const sizeVariant = toLoaderSize(selectedVariants.size || 'default')

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--recursica_brand_dimensions_gutters_vertical)',
        alignItems: 'center',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--recursica_brand_dimensions_gutters_vertical)',
          alignItems: 'center',
        }}
      >
        <h2 style={h2Style}>{sizeVariant}</h2>
        <Loader size={sizeVariant} />
      </div>
    </div>
  )
}
