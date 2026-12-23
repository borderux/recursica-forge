/**
 * Toolbar → real adapter: SegmentedControl.
 *
 * Each case writes the Forge variable the SegmentedControl toolbar edits (updateCssVar) and checks
 * that the real adapter's rendered control picks it up in its computed style. renderWithForge
 * supplies the values (VarsProvider + scoped CSS engine) and the adapter stylesheet the rules, as
 * in the app. Mirrors RealAdapter.toolbar.test.tsx.
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { screen, waitFor, act } from '@testing-library/react'
import { renderWithForge } from '../../../test-utils/renderWithForge'
import { preloadComponent } from '../../registry'
import { SegmentedControl } from '../SegmentedControl'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { buildComponentCssVarPath, getComponentLevelCssVar } from '../../utils/cssVarNames'

type Case = {
  name: string
  /** The Forge variable the toolbar writes. */
  forgeVar: string
  value: string
  /** Element the adapter styles. */
  target: () => HTMLElement
  /** Computed-style property to read, and the value it must resolve to. */
  property: string
  expected: string
}

const items = [
  { value: 'option1', label: 'Option 1' },
  { value: 'option2', label: 'Option 2' },
  { value: 'option3', label: 'Option 3' },
]

const byClass = (fragment: string, from: Element = document.body) => {
  const el = from.querySelector(`[class*="${fragment}"]`) as HTMLElement | null
  if (!el) throw new Error(`no element with class containing "${fragment}"`)
  return el
}
const root = () => byClass('SegmentedControl-module__root')
const indicator = () => byClass('SegmentedControl-module__indicator')
const labelOf = (text: string) => () =>
  screen.getByText(text).closest('[class*="SegmentedControl-module__label"]') as HTMLElement

const controlVar = (prop: string) => getComponentLevelCssVar('SegmentedControl', prop)
const itemVar = (prop: string) => getComponentLevelCssVar('SegmentedControlItem', `item.${prop}`)
const stateColorVar = (state: 'selected' | 'unselected', prop: string) =>
  buildComponentCssVarPath(
    'SegmentedControlItem',
    'variants',
    'selection-states',
    state,
    'properties',
    'colors',
    'layer-0',
    prop,
  )

const cases: Case[] = [
  {
    name: 'container background color',
    forgeVar: buildComponentCssVarPath(
      'SegmentedControl',
      'properties',
      'colors',
      'layer-0',
      'background-color',
    ),
    value: '#ff0000',
    target: root,
    property: 'background-color',
    expected: 'rgb(255, 0, 0)',
  },
  {
    name: 'container border radius',
    forgeVar: controlVar('border-radius'),
    value: '13px',
    target: root,
    property: 'border-top-left-radius',
    expected: '13px',
  },
  {
    name: 'container horizontal padding',
    forgeVar: controlVar('padding-horizontal'),
    value: '21px',
    target: root,
    property: 'padding-left',
    expected: '21px',
  },
  {
    name: 'item gap',
    forgeVar: controlVar('item-gap'),
    value: '11px',
    target: root,
    property: 'column-gap',
    expected: '11px',
  },
  {
    name: 'item height',
    forgeVar: itemVar('height'),
    value: '53px',
    target: labelOf('Option 2'),
    property: 'height',
    expected: '53px',
  },
  {
    name: 'item horizontal padding',
    forgeVar: itemVar('padding-horizontal'),
    value: '19px',
    target: labelOf('Option 2'),
    property: 'padding-left',
    expected: '19px',
  },
  {
    name: 'selected background color',
    forgeVar: stateColorVar('selected', 'background-color'),
    value: '#00ff00',
    target: indicator,
    property: 'background-color',
    expected: 'rgb(0, 255, 0)',
  },
  {
    name: 'selected text color',
    forgeVar: stateColorVar('selected', 'text-color'),
    value: '#0000ff',
    target: labelOf('Option 1'),
    property: 'color',
    expected: 'rgb(0, 0, 255)',
  },
  {
    name: 'unselected text color',
    forgeVar: stateColorVar('unselected', 'text-color'),
    value: '#ff00ff',
    target: labelOf('Option 2'),
    property: 'color',
    expected: 'rgb(255, 0, 255)',
  },
]

async function renderControl(orientation: 'horizontal' | 'vertical' = 'horizontal') {
  renderWithForge(
    <SegmentedControl items={items} orientation={orientation} layer="layer-0" value="option1" />,
  )
  await screen.findByText('Option 1', {}, { timeout: 30000 })
}

async function expectRestyles(c: Case) {
  const el = c.target()
  expect(el, `${c.name}: target element`).toBeTruthy()
  // Guard against a vacuous pass: the value must not already be the test value.
  expect(getComputedStyle(el).getPropertyValue(c.property)).not.toBe(c.expected)
  await act(async () => {
    updateCssVar(c.forgeVar, c.value)
    window.dispatchEvent(new CustomEvent('cssVarsUpdated', { detail: { cssVars: [c.forgeVar] } }))
  })
  await waitFor(
    () => {
      expect(getComputedStyle(el).getPropertyValue(c.property)).toBe(c.expected)
    },
    { timeout: 5000 },
  )
}

describe('Toolbar → real adapter: SegmentedControl', () => {
  beforeAll(async () => {
    await preloadComponent('mantine', 'SegmentedControl')
  })

  for (const c of cases) {
    it(`restyles ${c.name}`, async () => {
      await renderControl()
      await expectRestyles(c)
    }, 60000)
  }

  it('marks the vertical orientation for the adapter stylesheet', async () => {
    await renderControl('vertical')
    expect(root().getAttribute('data-orientation')).toBe('vertical')
  }, 60000)
})
