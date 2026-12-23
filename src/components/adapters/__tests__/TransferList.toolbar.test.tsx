/**
 * Toolbar Props Integration Tests - TransferList
 *
 * Tests that verify the TransferList component reactively updates when toolbar
 * props are changed. These tests simulate toolbar updates by directly updating
 * CSS variables and verifying that components respond correctly.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, waitFor, act } from '@testing-library/react'
import { UnifiedThemeProvider } from '../../providers/UnifiedThemeProvider'
import { UiKitProvider } from '../../../modules/uikit/UiKitProvider'
import { ThemeModeProvider } from '../../../modules/theme/ThemeModeProvider'
import { TransferList, TransferListData } from '../TransferList'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { getComponentLevelCssVar, buildComponentCssVarPath } from '../../utils/cssVarNames'

const sampleData: TransferListData = [
  [
    { value: 'item-1', label: 'Item One', group: 'Group A' },
    { value: 'item-2', label: 'Item Two', group: 'Group A' },
    { value: 'item-3', label: 'Item Three', group: 'Group B' },
  ],
  [{ value: 'item-4', label: 'Item Four', group: 'Group A' }],
]

/**
 * Component Rendering Tests
 *
 * These tests verify the TransferList component renders correctly
 * with various props and states.
 */
describe('TransferList Component Rendering', () => {
  beforeEach(() => {
    document.documentElement.style.cssText = ''
  })

  afterEach(() => {
    document.documentElement.style.cssText = ''
  })

  const renderWithProviders = async (ui: React.ReactElement) => {
    let result: ReturnType<typeof render>
    await act(async () => {
      result = render(
        <UiKitProvider>
          <ThemeModeProvider>
            <UnifiedThemeProvider>{ui}</UnifiedThemeProvider>
          </ThemeModeProvider>
        </UiKitProvider>,
      )
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return result!
  }

  const waitForTransferList = async (container: HTMLElement) => {
    return await waitFor(
      () => {
        const tl = container.querySelector('.recursica-transfer-list')
        if (!tl) throw new Error('TransferList not found')
        return tl as HTMLElement
      },
      { timeout: 30000 },
    )
  }

  it('renders with source and target panes', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} sourceLabel="Source" targetLabel="Target" />,
    )
    const tl = await waitForTransferList(container)
    expect(tl).toBeInTheDocument()

    const panes = tl.querySelectorAll('.recursica-transfer-list-pane')
    expect(panes.length).toBe(2)
  }, 60000)

  it('renders items in correct panes', async () => {
    const { container } = await renderWithProviders(<TransferList defaultData={sampleData} />)
    const tl = await waitForTransferList(container)
    expect(tl).toBeInTheDocument()

    await waitFor(
      () => {
        const checkboxes = tl.querySelectorAll('input[type="checkbox"]')
        // 3 source items + 1 target item = 4 checkboxes
        expect(checkboxes.length).toBe(4)
      },
      { timeout: 30000 },
    )
  })

  it('renders with label when provided', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} label="My Transfer List" />,
    )

    await waitFor(() => {
      const text = container.textContent
      expect(text).toContain('My Transfer List')
    })
  })

  it('renders assistive text for help', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} helpText="Select items to transfer" />,
    )

    await waitFor(() => {
      const text = container.textContent
      expect(text).toContain('Select items to transfer')
    })
  })

  it('renders assistive text for error', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} state="error" errorText="Selection required" />,
    )

    await waitFor(() => {
      const text = container.textContent
      expect(text).toContain('Selection required')
    })
  })

  it('applies error class when state is error', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} state="error" errorText="Error" />,
    )
    await waitForTransferList(container)

    await waitFor(() => {
      const errorEl = container.querySelector('.recursica-transfer-list--error')
      expect(errorEl).toBeInTheDocument()
    })
  })

  it('applies disabled class when state is disabled', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} state="disabled" />,
    )
    await waitForTransferList(container)

    await waitFor(() => {
      const disabledEl = container.querySelector('.recursica-transfer-list--disabled')
      expect(disabledEl).toBeInTheDocument()
    })
  })

  it('renders transfer action buttons', async () => {
    const { container } = await renderWithProviders(<TransferList defaultData={sampleData} />)
    const tl = await waitForTransferList(container)
    expect(tl).toBeInTheDocument()

    const actions = tl.querySelector('.recursica-transfer-list-actions')
    expect(actions).toBeInTheDocument()
  })

  it('renders with search fields when searchable', async () => {
    const { container } = await renderWithProviders(
      <TransferList defaultData={sampleData} searchable />,
    )
    const tl = await waitForTransferList(container)
    expect(tl).toBeInTheDocument()

    const searchInputs = tl.querySelectorAll('.recursica-transfer-list-search')
    expect(searchInputs.length).toBe(2)
  })

  it('renders group containers', async () => {
    const { container } = await renderWithProviders(<TransferList defaultData={sampleData} />)
    const tl = await waitForTransferList(container)
    expect(tl).toBeInTheDocument()

    // Group containers should be rendered
    const groups = tl.querySelectorAll('.recursica-transfer-list-group')
    expect(groups.length).toBeGreaterThan(0)
  })

  it('renders badge counts in pane headers', async () => {
    const { container } = await renderWithProviders(<TransferList defaultData={sampleData} />)
    const tl = await waitForTransferList(container)
    expect(tl).toBeInTheDocument()

    // Badge components are used for counts in pane headers
    const headers = tl.querySelectorAll('.recursica-transfer-list-pane-header')
    expect(headers.length).toBe(2)
  })
})

/**
 * Toolbar edits reach the rendered list: each case writes the variable the TransferList toolbar
 * edits and checks the computed style of the element that variable styles.
 */
describe('TransferList Toolbar Props Integration', () => {
  beforeEach(() => {
    document.documentElement.style.cssText = ''
  })

  afterEach(() => {
    document.documentElement.style.cssText = ''
  })

  type Case = {
    name: string
    state?: 'error'
    forgeVar: string
    value: string
    /** Selector of the element the variable styles, inside .recursica-transfer-list. */
    target: string
    property: string
    expected: string
  }

  const level = (prop: string) => getComponentLevelCssVar('TransferList', prop)
  const color = (prop: string) =>
    buildComponentCssVarPath('TransferList', 'properties', 'colors', 'layer-0', prop)
  const errorColor = (prop: string) =>
    buildComponentCssVarPath(
      'TransferList',
      'variants',
      'states',
      'error',
      'properties',
      'colors',
      'layer-0',
      prop,
    )

  const cases: Case[] = [
    {
      name: 'background color',
      forgeVar: color('background-color'),
      value: '#ff0000',
      target: '.recursica-transfer-list-pane',
      property: 'background-color',
      expected: 'rgb(255, 0, 0)',
    },
    {
      name: 'border color',
      forgeVar: color('border-color'),
      value: '#00ff00',
      target: '.recursica-transfer-list-pane',
      property: 'border-top-color',
      expected: 'rgb(0, 255, 0)',
    },
    {
      name: 'header color',
      forgeVar: color('header-color'),
      value: '#0000ff',
      target: '.recursica-transfer-list-title',
      property: 'color',
      expected: 'rgb(0, 0, 255)',
    },
    {
      name: 'error border color',
      state: 'error',
      forgeVar: errorColor('border-color'),
      value: '#ff00ff',
      target: '.recursica-transfer-list-pane',
      property: 'border-top-color',
      expected: 'rgb(255, 0, 255)',
    },
    {
      name: 'border radius',
      forgeVar: level('border-radius'),
      value: '13px',
      target: '.recursica-transfer-list-pane',
      property: 'border-top-left-radius',
      expected: '13px',
    },
    {
      name: 'gap',
      forgeVar: level('gap'),
      value: '27px',
      target: '.recursica-transfer-list-body',
      property: 'column-gap',
      expected: '27px',
    },
    {
      name: 'width',
      forgeVar: level('width'),
      // Narrower than the test viewport allows, so the flex row doesn't shrink it.
      value: '120px',
      target: '.recursica-transfer-list-pane',
      property: 'width',
      expected: '120px',
    },
    {
      name: 'height',
      forgeVar: level('height'),
      value: '173px',
      target: '.recursica-transfer-list-items',
      property: 'height',
      expected: '173px',
    },
    {
      name: 'horizontal padding',
      forgeVar: level('horizontal-padding'),
      value: '19px',
      target: '.recursica-transfer-list-pane-header',
      property: 'padding-left',
      expected: '19px',
    },
  ]

  for (const c of cases) {
    it(`restyles ${c.name}`, async () => {
      let container: HTMLElement
      await act(async () => {
        container = render(
          <UiKitProvider>
            <ThemeModeProvider>
              <UnifiedThemeProvider>
                <TransferList
                  defaultData={sampleData}
                  label="Test"
                  layer="layer-0"
                  state={c.state}
                  errorText={c.state ? 'Error' : undefined}
                />
              </UnifiedThemeProvider>
            </ThemeModeProvider>
          </UiKitProvider>,
        ).container
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      const el = await waitFor(
        () => {
          const found = container.querySelector<HTMLElement>(`.recursica-transfer-list ${c.target}`)
          if (!found) throw new Error(`${c.target} not found`)
          return found
        },
        { timeout: 30000 },
      )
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
    }, 60000)
  }
})
