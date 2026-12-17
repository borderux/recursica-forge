import type { ComponentLayer } from '../../components/registry/types'
import { Link } from '../../components/adapters/Link'
import { iconNameToReactComponent } from './iconUtils'

interface LinkPreviewProps {
  selectedVariants: Record<string, string>
  selectedLayer: ComponentLayer
  componentElevation?: string
}

export default function LinkPreview({ selectedVariants, selectedLayer }: LinkPreviewProps) {
  const state = selectedVariants.states || 'default'
  const ArrowUpRightIcon = iconNameToReactComponent('arrow-top-right-on-square')

  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
      <Link href="#" layer={selectedLayer} forceState={state}>
        Visit the Forge
      </Link>
      <Link
        href="#"
        layer={selectedLayer}
        forceState={state}
        startIcon={ArrowUpRightIcon ? <ArrowUpRightIcon /> : undefined}
      >
        Goblin Archives
      </Link>
      <Link
        href="#"
        layer={selectedLayer}
        forceState={state}
        endIcon={ArrowUpRightIcon ? <ArrowUpRightIcon /> : undefined}
      >
        Rune Codex
      </Link>
    </div>
  )
}
