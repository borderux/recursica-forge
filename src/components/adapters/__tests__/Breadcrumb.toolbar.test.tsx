/**
 * Toolbar Props Integration Tests - Breadcrumb (local adapter)
 *
 * The ui-kit gives Breadcrumb two properties, padding and item-gap. Each case writes the variable
 * the toolbar edits and checks the computed style of the element it styles.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, waitFor, act } from '@testing-library/react'
import { UnifiedThemeProvider } from '../../providers/UnifiedThemeProvider'
import { UiKitProvider } from '../../../modules/uikit/UiKitProvider'
import { ThemeModeProvider } from '../../../modules/theme/ThemeModeProvider'
import { Breadcrumb } from '../Breadcrumb'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { getComponentLevelCssVar } from '../../utils/cssVarNames'

const sampleItems = [
  { label: 'Home', href: '#' },
  { label: 'Category', href: '#' },
  { label: 'Current Page' },
]

type Case = {
  name: string
  forgeVar: string
  value: string
  /** Selector of the element the variable styles. */
  target: string
  property: string
  expected: string
}

const cases: Case[] = [
  {
    name: 'padding',
    forgeVar: getComponentLevelCssVar('Breadcrumb', 'padding'),
    value: '21px',
    target: '.mantine-Breadcrumbs-root',
    property: 'padding-left',
    expected: '21px',
  },
  {
    name: 'item gap',
    forgeVar: getComponentLevelCssVar('Breadcrumb', 'item-gap'),
    value: '17px',
    target: '.mantine-Breadcrumbs-separator',
    property: 'margin-left',
    expected: '17px',
  },
]

describe('Breadcrumb Toolbar Props Integration', () => {
  beforeEach(() => {
    document.documentElement.style.cssText = ''
  })

  afterEach(() => {
    document.documentElement.style.cssText = ''
  })

  const renderBreadcrumb = async () => {
    let container: HTMLElement
    await act(async () => {
      container = render(
        <UiKitProvider>
          <ThemeModeProvider>
            <UnifiedThemeProvider>
              <Breadcrumb items={sampleItems} layer="layer-0" />
            </UnifiedThemeProvider>
          </ThemeModeProvider>
        </UiKitProvider>,
      ).container
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return waitFor(
      () => {
        const root = container.querySelector<HTMLElement>('.mantine-Breadcrumbs-root')
        if (!root) throw new Error('Breadcrumb not found')
        return root
      },
      { timeout: 30000 },
    )
  }

  it('renders an item and a separator between each pair', async () => {
    const root = await renderBreadcrumb()
    expect(root.querySelectorAll('.recursica-breadcrumb-item')).toHaveLength(3)
    expect(root.querySelectorAll('.mantine-Breadcrumbs-separator')).toHaveLength(2)
  })

  for (const c of cases) {
    it(`restyles ${c.name}`, async () => {
      const root = await renderBreadcrumb()
      const el = root.matches(c.target) ? root : root.querySelector<HTMLElement>(c.target)
      if (!el) throw new Error(`${c.target} not found`)
      // Guard against a vacuous pass: the value must not already be the test value.
      expect(getComputedStyle(el).getPropertyValue(c.property)).not.toBe(c.expected)

      await act(async () => {
        updateCssVar(c.forgeVar, c.value)
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', { detail: { cssVars: [c.forgeVar] } }),
        )
      })

      await waitFor(() => {
        expect(getComputedStyle(el).getPropertyValue(c.property)).toBe(c.expected)
      })
    })
  }
})
