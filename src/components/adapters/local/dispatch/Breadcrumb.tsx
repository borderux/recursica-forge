/**
 * Breadcrumb Component Adapter
 *
 * Unified Breadcrumb component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type BreadcrumbItem = {
  label: string
  href?: string
}

export type BreadcrumbProps = {
  items: BreadcrumbItem[]
  separator?: 'slash' | 'chevron' | 'arrow'
  showHomeIcon?: boolean
  layer?: ComponentLayer
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps

export function Breadcrumb({
  items,
  separator = 'slash',
  showHomeIcon = false,
  layer = 'layer-0',
  className,
  style,
  mantine,
}: BreadcrumbProps) {
  const Component = useComponent('Breadcrumb')

  // Limit to 5 items maximum
  const limitedItems = items.slice(0, 5)

  // Map unified props to library-specific props
  const libraryProps = {
    items: limitedItems,
    separator,
    showHomeIcon,
    layer,
    className,
    style,
    mantine,
  }

  return (
    <Suspense fallback={<span />}>
      <Component {...libraryProps} />
    </Suspense>
  )
}
