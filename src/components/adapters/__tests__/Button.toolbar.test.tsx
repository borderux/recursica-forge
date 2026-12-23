/**
 * Toolbar → real adapter: Button.
 *
 * Each case writes the Forge variable the Button toolbar edits (updateCssVar) and checks that the
 * real adapter's rendered button picks it up in its computed style. renderWithForge supplies the
 * values (VarsProvider + scoped CSS engine) and the adapter stylesheet supplies the rules, as in
 * the app. Mirrors RealAdapter.toolbar.test.tsx.
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { screen, waitFor, act } from '@testing-library/react'
import { renderWithForge } from '../../../test-utils/renderWithForge'
import { preloadComponent } from '../../registry'
import { Button } from '../Button'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { buildComponentCssVarPath } from '../../utils/cssVarNames'

type Variant = 'solid' | 'outline' | 'text'
type Size = 'default' | 'small'

type Case = {
  name: string
  variant: Variant
  size: Size
  /** Render with an icon (the button then reads the icon-label content tokens). */
  withIcon?: boolean
  /** The Forge variable the toolbar writes. */
  forgeVar: string
  value: string
  /** Element the adapter styles. */
  target: () => HTMLElement
  /** Computed-style property to read, and the value it must resolve to. */
  property: string
  expected: string
}

const colorVar = (variant: Variant, prop: string) =>
  buildComponentCssVarPath(
    'Button',
    'variants',
    'styles',
    variant,
    'properties',
    'colors',
    'layer-0',
    prop,
  )
const sizeVar = (size: Size, ...prop: string[]) =>
  buildComponentCssVarPath('Button', 'variants', 'sizes', size, 'properties', ...prop)
const labelVar = (size: Size, prop: string) =>
  buildComponentCssVarPath(
    'Button',
    'variants',
    'content',
    'label',
    'variants',
    'sizes',
    size,
    'properties',
    prop,
  )

const LABEL = 'Press'
const button = () => screen.getByText(LABEL).closest('button') as HTMLElement
const label = () => screen.getByText(LABEL) as HTMLElement

const iconWrapper = () =>
  button().querySelector('[class*="Button-module__iconWrapper"]') as HTMLElement
const section = () => button().querySelector('[class*="Button-module__section"]') as HTMLElement

async function renderButton(c: Case) {
  renderWithForge(
    <Button
      variant={c.variant}
      size={c.size}
      layer="layer-0"
      icon={c.withIcon ? <svg /> : undefined}
    >
      {LABEL}
    </Button>,
  )
  await screen.findByText(LABEL, {}, { timeout: 30000 })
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

const cases: Case[] = [
  {
    name: 'solid background color',
    variant: 'solid',
    size: 'default',
    forgeVar: colorVar('solid', 'background-color'),
    value: '#ff0000',
    target: button,
    property: 'background-color',
    expected: 'rgb(255, 0, 0)',
  },
  {
    name: 'solid text color',
    variant: 'solid',
    size: 'default',
    forgeVar: colorVar('solid', 'text-color'),
    value: '#00ff00',
    target: label,
    property: 'color',
    expected: 'rgb(0, 255, 0)',
  },
  {
    name: 'outline text color',
    variant: 'outline',
    size: 'default',
    forgeVar: colorVar('outline', 'text-color'),
    value: '#0000ff',
    target: label,
    property: 'color',
    expected: 'rgb(0, 0, 255)',
  },
  {
    name: 'outline border color',
    variant: 'outline',
    size: 'default',
    forgeVar: colorVar('outline', 'border-color'),
    value: '#ff00ff',
    target: button,
    property: 'border-top-color',
    expected: 'rgb(255, 0, 255)',
  },
  {
    name: 'text variant text color',
    variant: 'text',
    size: 'default',
    forgeVar: colorVar('text', 'text-color'),
    value: '#00ffff',
    target: label,
    property: 'color',
    expected: 'rgb(0, 255, 255)',
  },
  {
    name: 'default height',
    variant: 'solid',
    size: 'default',
    forgeVar: sizeVar('default', 'height'),
    value: '61px',
    target: button,
    property: 'height',
    expected: '61px',
  },
  {
    name: 'small height',
    variant: 'solid',
    size: 'small',
    forgeVar: sizeVar('small', 'height'),
    value: '27px',
    target: button,
    property: 'height',
    expected: '27px',
  },
  {
    name: 'font size',
    variant: 'solid',
    size: 'default',
    forgeVar: sizeVar('default', 'text', 'font-size'),
    value: '23px',
    target: label,
    property: 'font-size',
    expected: '23px',
  },
  {
    name: 'max label width',
    variant: 'solid',
    size: 'default',
    forgeVar: sizeVar('default', 'max-label-width'),
    value: '77px',
    target: label,
    property: 'max-width',
    expected: '77px',
  },
  {
    name: 'horizontal padding',
    variant: 'solid',
    size: 'default',
    forgeVar: labelVar('default', 'horizontal-padding'),
    value: '31px',
    target: button,
    property: 'padding-left',
    expected: '31px',
  },
  {
    name: 'border radius',
    variant: 'solid',
    size: 'default',
    forgeVar: labelVar('default', 'border-radius'),
    value: '9px',
    target: button,
    property: 'border-top-left-radius',
    expected: '9px',
  },
  {
    name: 'min width',
    variant: 'solid',
    size: 'default',
    forgeVar: labelVar('default', 'min-width'),
    value: '211px',
    target: button,
    property: 'min-width',
    expected: '211px',
  },
  {
    name: 'icon size',
    variant: 'solid',
    size: 'default',
    withIcon: true,
    forgeVar: sizeVar('default', 'icon'),
    value: '29px',
    target: iconWrapper,
    property: 'width',
    expected: '29px',
  },
  {
    name: 'icon-text gap',
    variant: 'solid',
    size: 'default',
    withIcon: true,
    forgeVar: sizeVar('default', 'icon-text-gap'),
    value: '17px',
    target: section,
    property: 'column-gap',
    expected: '17px',
  },
]

describe('Toolbar → real adapter: Button', () => {
  beforeAll(async () => {
    await preloadComponent('mantine', 'Button')
  })

  for (const c of cases) {
    it(`restyles ${c.name}`, async () => {
      await renderButton(c)
      await expectRestyles(c)
    }, 60000)
  }
})
