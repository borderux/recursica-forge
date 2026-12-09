import { useMemo } from 'react'
import { TextField } from '../../components/adapters/TextField'
import { iconNameToReactComponent } from './iconUtils'
import { useThemeMode } from '../theme/ThemeModeContext'
import { getGlobalCssVar } from '../../components/utils/cssVarNames'
import { h2Style } from './typographyStyles'

interface TextFieldPreviewProps {
  selectedVariants: Record<string, string> // e.g., { states: "default", layouts: "stacked" }
  selectedLayer: string // e.g., "layer-0"
  componentElevation?: string // Not used for TextField, but kept for consistency
}

export default function TextFieldPreview({
  selectedVariants,
  selectedLayer,
  componentElevation,
}: TextFieldPreviewProps) {
  const { mode } = useThemeMode()

  // Extract variants from selectedVariants
  const state = selectedVariants.states || 'default'

  // Get form vertical gutter CSS variable
  const formVerticalGutterVar = getGlobalCssVar('form', 'properties', 'vertical-item-gap', mode)

  // Get icon components for examples
  const SmileyIcon = iconNameToReactComponent('star')
  const HeartIcon = iconNameToReactComponent('warning')

  // Show both layouts
  const layoutsToShow: string[] = selectedVariants.layout ? [selectedVariants.layout] : ['stacked']

  const verticalGutter = 'var(--recursica_brand_dimensions_gutters_vertical)'

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: verticalGutter,
        width: '100%',
        alignItems: 'flex-start',
      }}
    >
      {layoutsToShow.map((layoutVariant) => (
        <div
          key={layoutVariant}
          style={{
            width: '100%',
            maxWidth: '400px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: `var(${formVerticalGutterVar})`,
              width: '100%',
            }}
          >
            {/* Default state - show two examples: one with value, one with placeholder only */}
            {state === 'default' && (
              <>
                <TextField
                  label="Forge Name"
                  placeholder="Enter artifact name..."
                  defaultValue="Obsidian Gauntlets of the Northern Keep"
                  leadingIcon={SmileyIcon ? <SmileyIcon /> : <span>😊</span>}
                  state="default"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
                <TextField
                  label="Rune Inscription"
                  placeholder="Enter rune sequence..."
                  helpText="Use ancient dwarvish notation"
                  trailingIcon={SmileyIcon ? <SmileyIcon /> : <span>😊</span>}
                  state="default"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
              </>
            )}

            {/* Error state */}
            {state === 'error' && (
              <>
                <TextField
                  label="Forge Name"
                  placeholder="Enter artifact name..."
                  defaultValue="Obsidian Gauntlets"
                  errorText="Name already claimed by another forge master"
                  leadingIcon={HeartIcon ? <HeartIcon /> : <span>⚠</span>}
                  state="error"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
                <TextField
                  label="Rune Inscription"
                  placeholder="Enter rune sequence..."
                  errorText="Invalid rune sequence detected"
                  trailingIcon={HeartIcon ? <HeartIcon /> : <span>⚠</span>}
                  state="error"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
              </>
            )}

            {/* Disabled state */}
            {state === 'disabled' && (
              <>
                <TextField
                  label="Forge Name"
                  placeholder="Enter artifact name..."
                  leadingIcon={SmileyIcon ? <SmileyIcon /> : <span>😊</span>}
                  state="disabled"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
                <TextField
                  label="Rune Inscription"
                  placeholder="Enter rune sequence..."
                  trailingIcon={HeartIcon ? <HeartIcon /> : <span>⚠</span>}
                  state="disabled"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
              </>
            )}

            {/* Focus state (shows default with focus styling via CSS) */}
            {state === 'focus' && (
              <>
                <TextField
                  label="Forge Name"
                  placeholder="Enter artifact name..."
                  leadingIcon={SmileyIcon ? <SmileyIcon /> : <span>😊</span>}
                  state="focus"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
                <TextField
                  label="Rune Inscription"
                  placeholder="Enter rune sequence..."
                  trailingIcon={HeartIcon ? <HeartIcon /> : <span>⚠</span>}
                  state="focus"
                  layout={layoutVariant}
                  layer={selectedLayer as any}
                />
              </>
            )}
            {/* Custom/unknown state — renders a basic field so styling changes are visible */}
            {state !== 'default' &&
              state !== 'error' &&
              state !== 'disabled' &&
              state !== 'focus' && (
                <TextField
                  label="Forge Name"
                  placeholder="Enter artifact name..."
                  defaultValue="Obsidian Gauntlets of the Northern Keep"
                  state={state as any}
                  layout={layoutVariant as any}
                  layer={selectedLayer as any}
                />
              )}
          </div>
        </div>
      ))}
    </div>
  )
}
