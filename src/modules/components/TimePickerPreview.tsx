import type { ComponentLayer } from '../../components/registry/types'
import { TimePicker } from '../../components/adapters/TimePicker'
import { useThemeMode } from '../theme/ThemeModeContext'
import { getGlobalCssVar } from '../../components/utils/cssVarNames'

interface TimePickerPreviewProps {
  selectedVariants: Record<string, string> // e.g., { states: "default", layouts: "stacked" }
  selectedLayer: ComponentLayer
  componentElevation?: string // Not used for TimePicker, but kept for consistency
}

export default function TimePickerPreview({
  selectedVariants,
  selectedLayer,
}: TimePickerPreviewProps) {
  const { mode } = useThemeMode()

  // Extract variants from selectedVariants
  const state = selectedVariants.states || 'default'

  // Get form vertical gutter CSS variable
  const formVerticalGutterVar = getGlobalCssVar('form', 'properties', 'vertical-item-gap', mode)

  const verticalGutter = 'var(--recursica_brand_dimensions_gutters_vertical)'

  // Show both layouts
  const layoutsToShow: string[] = selectedVariants.layout ? [selectedVariants.layout] : ['stacked']

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: verticalGutter,
        alignItems: 'flex-start',
      }}
    >
      {layoutsToShow.map((layoutVariant) => (
        <div
          key={layoutVariant}
          style={{
            maxWidth: '700px',
            width: '100%',
            alignSelf: 'center',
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
            {/* Default state */}
            {state === 'default' && (
              <>
                <TimePicker
                  label="Raid begins"
                  defaultValue="09:30"
                  period="AM"
                  state="default"
                  layout={layoutVariant}
                  layer={selectedLayer}
                />
                <TimePicker
                  label="Raid ends"
                  placeholder="Set ambush hour"
                  helpText="Goblins sleep after midnight"
                  period="PM"
                  state="default"
                  layout={layoutVariant}
                  layer={selectedLayer}
                />
              </>
            )}

            {/* Error state */}
            {state === 'error' && (
              <>
                <TimePicker
                  label="Potion brew start"
                  defaultValue="09:30"
                  errorText="The cauldron overflowed!"
                  period="AM"
                  state="error"
                  layout={layoutVariant}
                  layer={selectedLayer}
                />
                <TimePicker
                  label="Brew finish"
                  placeholder="Set brew hour"
                  errorText="Invalid moon phase detected"
                  period="PM"
                  state="error"
                  layout={layoutVariant}
                  layer={selectedLayer}
                />
              </>
            )}

            {/* Disabled state */}
            {state === 'disabled' && (
              <TimePicker
                label="Lair closing time"
                defaultValue=""
                period="AM"
                state="disabled"
                layout={layoutVariant}
                layer={selectedLayer}
              />
            )}

            {/* Focus state */}
            {state === 'focus' && (
              <TimePicker
                label="Dungeon curfew"
                placeholder="Set curfew hour"
                period="AM"
                state="focus"
                layout={layoutVariant}
                layer={selectedLayer}
              />
            )}

            {/* Custom/unknown state — renders a basic field so styling changes are visible */}
            {state !== 'default' &&
              state !== 'error' &&
              state !== 'disabled' &&
              state !== 'focus' && (
                <TimePicker
                  label="Goblin market hours"
                  state={state}
                  period="AM"
                  layout={layoutVariant}
                  layer={selectedLayer}
                />
              )}
          </div>
        </div>
      ))}
    </div>
  )
}
