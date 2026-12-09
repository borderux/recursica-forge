import { Button } from '../../components/adapters/Button'
import { getComponentCssVar, buildComponentCssVarPath } from '../../components/utils/cssVarNames'
import { iconNameToReactComponent } from './iconUtils'
import './ButtonPreview.css'

interface ButtonPreviewProps {
  selectedVariants: Record<string, string> // e.g., { color: "solid", size: "default" }
  selectedLayer: string // e.g., "layer-0"
  componentElevation?: string // e.g., "elevation-0", "elevation-1", etc.
}

export default function ButtonPreview({
  selectedVariants,
  selectedLayer,
  componentElevation,
}: ButtonPreviewProps) {
  // Use 'style' instead of 'color' to match the new toolbar structure
  const styleVariant = selectedVariants.style || 'solid'
  const sizeVariant = selectedVariants.size || 'default'

  // Use the selected layer
  const actualLayer = selectedLayer as any

  // Get icon size and gap CSS variables for proper sizing
  const sizePrefix = sizeVariant === 'small' ? 'small' : 'default'
  const iconSizeVar = getComponentCssVar('Button', 'size', `${sizePrefix}-icon`, undefined)
  const iconGapVar = getComponentCssVar('Button', 'size', `${sizePrefix}-icon-text-gap`, undefined)

  // Content variant horizontal padding CSS vars (cross-variant: content × size)
  const labelPaddingVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'label',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'horizontal-padding',
  )
  const iconOnlyPaddingVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'icon-only',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'horizontal-padding',
  )
  const iconLabelPaddingVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'icon-label',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'horizontal-padding',
  )

  // Content variant border-radius CSS vars (content × size)
  const labelBorderRadiusVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'label',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'border-radius',
  )
  const iconOnlyBorderRadiusVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'icon-only',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'border-radius',
  )
  const iconLabelBorderRadiusVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'icon-label',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'border-radius',
  )

  // Style overrides for each content mode
  const labelPaddingStyle: React.CSSProperties = {
    paddingLeft: `var(${labelPaddingVar})`,
    paddingRight: `var(${labelPaddingVar})`,
    ['--button-border-radius' as string]: `var(${labelBorderRadiusVar})`,
  }
  const iconOnlyPaddingStyle: React.CSSProperties = {
    paddingLeft: `var(${iconOnlyPaddingVar})`,
    paddingRight: `var(${iconOnlyPaddingVar})`,
    ['--button-border-radius' as string]: `var(${iconOnlyBorderRadiusVar})`,
  }
  const iconLabelPaddingStyle: React.CSSProperties = {
    paddingLeft: `var(${iconLabelPaddingVar})`,
    paddingRight: `var(${iconLabelPaddingVar})`,
    ['--button-border-radius' as string]: `var(${iconLabelBorderRadiusVar})`,
  }

  // Phosphor icon elements
  const SwordIcon = iconNameToReactComponent('sword')
  const HammerIcon = iconNameToReactComponent('hammer')
  const leadingIcon = SwordIcon ? <SwordIcon /> : undefined
  // Trailing icon for Mantine's rightSection. The adapter sizes the leading `icon` itself but
  // passes rightSection through untouched, so the icon is sized here from the same token. The
  // icon-text gap comes from the section's own spacing, as it does for the leading icon.
  const trailingIconElement = HammerIcon ? (
    <span
      style={{
        display: 'inline-flex',
        width: `var(${iconSizeVar})`,
        height: `var(${iconSizeVar})`,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <HammerIcon width="100%" height="100%" />
    </span>
  ) : undefined

  const contentVariant = selectedVariants.content || 'icon-label'

  return (
    <div className="button-preview">
      <div className="button-preview-row">
        {contentVariant === 'icon-only' ? (
          <>
            {/* Icon-only button */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              icon={leadingIcon}
              style={iconOnlyPaddingStyle}
            />

            {/* Disabled icon-only button */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              icon={leadingIcon}
              disabled
              style={iconOnlyPaddingStyle}
            />
          </>
        ) : contentVariant === 'label' ? (
          <>
            {/* Label-only button */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              style={labelPaddingStyle}
            >
              Enter Forge
            </Button>

            {/* Label-only button */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              style={labelPaddingStyle}
            >
              Draw Sword
            </Button>

            {/* Disabled label-only button */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              disabled
              style={labelPaddingStyle}
            >
              Sealed Gate
            </Button>
          </>
        ) : (
          <>
            {/* Icon + label button (leading icon) */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              icon={leadingIcon}
              style={iconLabelPaddingStyle}
            >
              Enter Forge
            </Button>

            {/* Icon + label button (leading icon) */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              icon={leadingIcon}
              style={iconLabelPaddingStyle}
            >
              Draw Sword
            </Button>

            {/* Icon + label button (trailing icon) */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              mantine={{
                rightSection: trailingIconElement,
              }}
              style={
                {
                  ...iconLabelPaddingStyle,
                  '--button-icon-text-gap': `var(${iconGapVar})`,
                  '--button-icon-size': `var(${iconSizeVar})`,
                } as React.CSSProperties
              }
            >
              Forge Hammer
            </Button>

            {/* Disabled icon + label button */}
            <Button
              variant={styleVariant as any}
              size={sizeVariant as any}
              layer={actualLayer}
              elevation={componentElevation}
              disabled
              style={iconLabelPaddingStyle}
            >
              Sealed Gate
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
