import type { ComponentLayer } from '../../components/registry/types'
import { Breadcrumb } from '../../components/adapters/Breadcrumb'
import type { BreadcrumbItem } from '../../components/adapters/Breadcrumb'

interface BreadcrumbPreviewProps {
  selectedVariants: Record<string, string> // e.g., { style: "interactive" }
  selectedLayer: ComponentLayer
  componentElevation?: string // Not used for breadcrumb, but kept for consistency
}

export default function BreadcrumbPreview({ selectedLayer }: BreadcrumbPreviewProps) {
  // Create sample breadcrumb items (up to 5 levels)
  const sampleItems: BreadcrumbItem[] = [
    { label: 'Obsidian Mountains', href: '#' },
    { label: 'Goblin Forge', href: '#' },
    { label: 'Armory', href: '#' },
    { label: 'Enchantments', href: '#' },
    { label: 'Rune Blade' }, // Last item is read-only
  ]

  // Limit to 5 items
  const items = sampleItems.slice(0, 5)

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
      {/* Chevron separator with home icon */}
      <Breadcrumb items={items} separator="chevron" showHomeIcon={true} layer={selectedLayer} />
    </div>
  )
}
