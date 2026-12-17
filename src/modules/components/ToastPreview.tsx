import type { ComponentLayer } from '../../components/registry/types'
import { Toast } from '../../components/adapters/Toast'
import { Button } from '../../components/adapters/Button'
import { iconNameToReactComponent } from './iconUtils'

interface ToastPreviewProps {
  selectedVariants: Record<string, string> // e.g., { color: "default" }
  selectedLayer: ComponentLayer
  componentElevation?: string // e.g., "elevation-0", "elevation-1", etc.
}

export default function ToastPreview({
  selectedVariants,
  selectedLayer,
  componentElevation,
}: ToastPreviewProps) {
  // Use 'style' instead of 'color' to match the new toolbar structure
  const styleVariant = (selectedVariants.style || 'default') as 'default' | 'success' | 'error'

  // Icon components for success and error variants
  const CheckIcon = iconNameToReactComponent('check')
  const XIcon = iconNameToReactComponent('x-mark')

  // Show only the selected variant (primary variant)
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        width: '100%',
        maxWidth: 600,
        alignItems: 'center',
        padding: 24,
      }}
    >
      <Toast
        variant={styleVariant}
        layer={selectedLayer}
        elevation={componentElevation}
        icon={
          styleVariant === 'success' ? (
            CheckIcon ? (
              <CheckIcon />
            ) : (
              <span>✓</span>
            )
          ) : styleVariant === 'error' ? (
            XIcon ? (
              <XIcon />
            ) : (
              <span>✕</span>
            )
          ) : undefined
        }
      >
        {styleVariant === 'default'
          ? 'The goblin forge is heating up — new runes detected in the chamber.'
          : styleVariant === 'success'
            ? 'Enchantment applied to the forge hammer successfully!'
            : 'The rune inscription failed — the obsidian shard was impure.'}
      </Toast>
      <Toast
        variant={styleVariant}
        layer={selectedLayer}
        elevation={componentElevation}
        icon={
          styleVariant === 'success' ? (
            CheckIcon ? (
              <CheckIcon />
            ) : (
              <span>✓</span>
            )
          ) : styleVariant === 'error' ? (
            XIcon ? (
              <XIcon />
            ) : (
              <span>✕</span>
            )
          ) : undefined
        }
        onClose={() => {}}
        action={
          <Button variant="text" size="small" layer={selectedLayer} onClick={() => {}}>
            Undo
          </Button>
        }
      >
        {styleVariant === 'default'
          ? 'The goblin council has approved your request to enter the deep mines.'
          : styleVariant === 'success'
            ? 'Mithril ore successfully smelted into three ingots.'
            : 'Crystal shard shattered during extraction — salvage recommended.'}
      </Toast>
    </div>
  )
}
