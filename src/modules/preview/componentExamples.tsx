/**
 * Stateful examples for the component preview sections. Kept apart from componentSections.tsx so
 * each is a stable module-level component: their state survives re-renders and theme switches.
 */

import React from 'react'
import { SwitchGroup } from '../../components/adapters/SwitchGroup'
import { SwitchItem } from '../../components/adapters/SwitchItem'
import { RadioButtonItem } from '../../components/adapters/RadioButtonItem'
import { RadioButtonGroup } from '../../components/adapters/RadioButtonGroup'
import type { ComponentLayer } from '../../components/registry/types'

export function SwitchItemExamples({ layer }: { layer: ComponentLayer }) {
  const [checked1, setChecked1] = React.useState(true)
  const [checked2, setChecked2] = React.useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SwitchItem checked={checked1} onChange={setChecked1} label="Squeak volume" layer={layer} />
      <SwitchItem
        checked={checked2}
        onChange={setChecked2}
        label="Steal shiny object"
        disabled
        layer={layer}
      />
    </div>
  )
}

export function SwitchGroupExample({ layer, layout }: { layer: ComponentLayer; layout: string }) {
  const [values, setValues] = React.useState<string[]>(['goblin-mode'])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <SwitchGroup
        label="Goblin Preferences"
        layout={layout}
        layer={layer}
        value={values}
        onChange={setValues}
      >
        <SwitchItem value="goblin-mode" label="Enable goblin mode" layer={layer} />
        <SwitchItem value="bite-ankles" label="Bite ankles" layer={layer} />
      </SwitchGroup>
    </div>
  )
}

export function RadioButtonGroupExample({
  layer,
  layout,
}: {
  layer: ComponentLayer
  layout: string
}) {
  const [selected1, setSelected1] = React.useState('opt1')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, width: '100%' }}>
      <RadioButtonGroup
        label="Forge Weapon"
        layout={layout}
        layer={layer}
        orientation="vertical"
        value={selected1}
        onChange={setSelected1}
      >
        <RadioButtonItem label="Obsidian Hammer" value="opt1" layer={layer} />
        <RadioButtonItem label="Runic Longsword" value="opt2" layer={layer} />
        <RadioButtonItem label="Crystal Spear" value="opt3" layer={layer} />
      </RadioButtonGroup>
    </div>
  )
}
