import type { ComponentLayer } from '../../components/registry/types'
import { Avatar } from '../../components/adapters/Avatar'
import type { AvatarColorVariant, AvatarContent } from '../../components/adapters/common/Avatar'

function isAvatarContent(style: string): style is AvatarContent {
  return style === 'text' || style === 'icon'
}

interface AvatarPreviewProps {
  selectedVariants: Record<string, string> // e.g., { color: "ghost", size: "default" }
  selectedLayer: ComponentLayer
  componentElevation?: string // e.g., "elevation-0", "elevation-1", etc.
}

export default function AvatarPreview({
  selectedVariants,
  selectedLayer,
  componentElevation,
}: AvatarPreviewProps) {
  // Combine style variants if both are selected
  // Primary style: text, icon, image
  // Appearance type: solid, ghost, outline (only for text and icon)
  const primaryStyle = selectedVariants.style || 'text'
  const appearanceType = selectedVariants.types || 'ghost'

  // Build combined variant string
  let colorVariant: AvatarColorVariant
  if (primaryStyle === 'image') {
    colorVariant = 'image'
  } else if (isAvatarContent(primaryStyle)) {
    colorVariant = `${primaryStyle}-${appearanceType}`
  } else {
    throw new Error(`Unknown Avatar style "${primaryStyle}": expected text, icon or image`)
  }
  const sizeVariant = selectedVariants.size || 'default'

  // Use the selected layer
  const actualLayer = selectedLayer

  // If variant is an icon variant and no fallback is provided, the Avatar component
  // will automatically use the "user" icon from Phosphor
  // If variant is "image", the Avatar component will automatically use the placeholder image
  const fallback = colorVariant?.startsWith('icon') || colorVariant === 'image' ? undefined : 'ZG'

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Avatar
        colorVariant={colorVariant}
        sizeVariant={sizeVariant as 'small' | 'default' | 'large'}
        layer={actualLayer}
        elevation={componentElevation}
        fallback={fallback}
        src={colorVariant === 'image' ? '/avatar-goblin.png' : undefined}
      />
    </div>
  )
}
