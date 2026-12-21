/**
 * Stateful examples for the component preview sections. Kept apart from componentSections.tsx so
 * each is a stable module-level component: their state survives re-renders and theme switches.
 */

import React from 'react'
import { SwitchGroup } from '../../components/adapters/SwitchGroup'
import { SwitchItem } from '../../components/adapters/SwitchItem'
import { CheckboxItem } from '../../components/adapters/CheckboxItem'
import { CheckboxGroup } from '../../components/adapters/CheckboxGroup'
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

export function CheckboxItemExamples({ layer }: { layer: ComponentLayer }) {
  const [checked1, setChecked1] = React.useState(false)
  const [checked2, setChecked2] = React.useState(true)
  const [checked3, setChecked3] = React.useState(false)
  const [checked4, setChecked4] = React.useState(false)
  const [checked5, setChecked5] = React.useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <CheckboxItem label="Checkbox item" checked={checked1} onChange={setChecked1} layer={layer} />
      <CheckboxItem label="Checked item" checked={checked2} onChange={setChecked2} layer={layer} />
      <CheckboxItem
        label="Disabled item"
        checked={checked3}
        onChange={setChecked3}
        disabled
        layer={layer}
      />
      <CheckboxItem
        label="Indeterminate item"
        checked={checked4}
        onChange={setChecked4}
        indeterminate
        layer={layer}
      />
      <CheckboxItem
        label="Disabled checked item"
        checked={true}
        onChange={() => {}}
        disabled
        layer={layer}
      />
      <CheckboxItem
        label="Disabled indeterminate item"
        checked={false}
        onChange={() => {}}
        indeterminate
        disabled
        layer={layer}
      />
      <CheckboxItem
        label="A curious goblin crept through the moonlit forest, clutching a handful of stolen trinkets that sparkled like tiny stars, all the while muttering about the great treasure map he'd found tucked inside an old boot at the bottom of the river"
        checked={checked5}
        onChange={setChecked5}
        layer={layer}
      />
    </div>
  )
}

export function CheckboxGroupExample({ layer }: { layer: ComponentLayer }) {
  const [values, setValues] = React.useState<string[]>([])

  return (
    <div style={{ width: '100%', maxWidth: 400 }}>
      <CheckboxGroup
        label="Checkbox group"
        layer={layer}
        orientation="vertical"
        value={values}
        onChange={setValues}
      >
        <CheckboxItem label="Option 1" value="opt1" layer={layer} />
        <CheckboxItem label="Option 2" value="opt2" layer={layer} />
        <CheckboxItem label="Option 3" value="opt3" layer={layer} />
      </CheckboxGroup>
    </div>
  )
}

export function RadioButtonItemExamples({ layer }: { layer: ComponentLayer }) {
  const [selected, setSelected] = React.useState('option2')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <RadioButtonItem
        label="Goblin war axe"
        checked={selected === 'option1'}
        onChange={() => setSelected('option1')}
        layer={layer}
      />
      <RadioButtonItem
        label="Obsidian dagger"
        checked={selected === 'option2'}
        onChange={() => setSelected('option2')}
        layer={layer}
      />
      <RadioButtonItem
        label="Forbidden blade"
        checked={false}
        onChange={() => {}}
        disabled
        layer={layer}
      />
      <RadioButtonItem
        label="Deep in the enchanted caverns beneath the goblin king's throne, a rebellious young goblin discovered an ancient spell book bound in dragon leather, and upon reading the first incantation aloud, accidentally turned every torch in the kingdom bright pink"
        checked={selected === 'option4'}
        onChange={() => setSelected('option4')}
        layer={layer}
      />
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
