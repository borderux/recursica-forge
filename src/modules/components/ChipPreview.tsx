import type { ComponentLayer } from '../../components/registry/types'
import { useState } from 'react'
import { Chip } from '../../components/adapters/Chip'
import { iconNameToReactComponent } from './iconUtils'

interface ChipPreviewProps {
  selectedVariants: Record<string, string> // e.g., { "selection-states": "unselected" }
  selectedLayer: ComponentLayer
  activeState?: string // active interaction-state tab (base/error)
  componentElevation?: string // e.g., "elevation-0", "elevation-1", etc.
}

export default function ChipPreview({
  selectedVariants,
  selectedLayer,
  activeState = 'base',
  componentElevation,
}: ChipPreviewProps) {
  // The Error interaction-state tab promotes chips to their error/error-selected colour set.
  // Chips have no disabled state — a non-interactive chip is simply a default chip.
  const isError = activeState === 'error'

  // The selection-state currently chosen in the toolbar. Built-ins are unselected/selected;
  // any other value is a custom variant the user created and is now editing.
  const selectedState = selectedVariants['selection-states'] || 'unselected'
  const isBuiltInState = selectedState === 'unselected' || selectedState === 'selected'

  // Selectable chips own their selection state so the user can toggle them on/off.
  const [selected, setSelected] = useState<Record<string, boolean>>({
    moonstone: false,
    mithril: true,
  })
  const toggle = (key: string) => setSelected((prev) => ({ ...prev, [key]: !prev[key] }))

  // Removable chips show the remove icon; removing one takes it out of the preview.
  const [removable, setRemovable] = useState(['Starmetal', 'Phoenix Feather'])
  const remove = (name: string) => setRemovable((prev) => prev.filter((n) => n !== name))

  // For built-in states, keep the rich demo: unselected + selected shown together, with the
  // Error tab overlaying the error colours, driven by the real checked/error props. For a
  // custom state, every chip renders that state via the `variant` escape hatch so its property
  // edits are reflected in the preview.
  const chipStateProps = (isSelected: boolean) =>
    isBuiltInState ? { checked: isSelected, error: isError } : { variant: selectedState }

  const ShieldIcon = iconNameToReactComponent('shield')
  const LightningIcon = iconNameToReactComponent('lightning')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, alignItems: 'flex-start' }}>
      {/* Default (non-selectable) chips — not interactive, no selection toggle */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip {...chipStateProps(false)} layer={selectedLayer} elevation={componentElevation}>
          Obsidian
        </Chip>
        <Chip
          {...chipStateProps(false)}
          layer={selectedLayer}
          elevation={componentElevation}
          icon={ShieldIcon ? <ShieldIcon /> : undefined}
        >
          Dragon Scale
        </Chip>
      </div>

      {/* Selectable chips — click to toggle the selection on/off */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip
          {...chipStateProps(selected.moonstone)}
          layer={selectedLayer}
          elevation={componentElevation}
          onClick={() => toggle('moonstone')}
        >
          Moonstone
        </Chip>
        <Chip
          {...chipStateProps(selected.mithril)}
          layer={selectedLayer}
          elevation={componentElevation}
          icon={LightningIcon ? <LightningIcon /> : undefined}
          onClick={() => toggle('mithril')}
        >
          Mithril Wire
        </Chip>
      </div>

      {/* Removable chips — the remove icon removes the chip */}
      {removable.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {removable.map((name) => (
            <Chip
              key={name}
              {...chipStateProps(false)}
              layer={selectedLayer}
              elevation={componentElevation}
              icon={name === 'Phoenix Feather' && ShieldIcon ? <ShieldIcon /> : undefined}
              deletable
              onDelete={() => remove(name)}
            >
              {name}
            </Chip>
          ))}
        </div>
      )}
    </div>
  )
}
