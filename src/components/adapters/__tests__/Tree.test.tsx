import { describe, expect, beforeAll, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { UnifiedThemeProvider } from '../../providers/UnifiedThemeProvider'
import { ThemeModeProvider } from '../../../modules/theme/ThemeModeProvider'
import { UiKitProvider } from '../../../modules/uikit/UiKitProvider'
import { Tree } from '../Tree'
import { preloadComponent } from '../../registry'
import '../../../components/registry/mantine'
import { buildComponentCssVarPath, getComponentLevelCssVar } from '../../utils/cssVarNames'

describe('Tree Component (Adapter)', () => {
  beforeAll(async () => {
    await Promise.all([import('@mantine/core')])
    await preloadComponent('mantine', 'Tree')
  })

  beforeEach(() => {
    document.documentElement.style.cssText = ''
  })

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(
      <UiKitProvider>
        <ThemeModeProvider>
          <UnifiedThemeProvider>{ui}</UnifiedThemeProvider>
        </ThemeModeProvider>
      </UiKitProvider>,
    )
  }

  const waitForTree = async (container: HTMLElement) => {
    return await waitFor(
      () => {
        const el = container.querySelector('.recursica-tree') as HTMLElement | null
        if (!el) throw new Error('Tree not found')
        return el
      },
      { timeout: 90000 },
    )
  }

  it('renders tree nodes', async () => {
    const data = [
      {
        value: 'root',
        label: 'Root Node',
        children: [{ value: 'child', label: 'Child Node' }],
      },
    ]
    const { container } = renderWithProviders(<Tree data={data} />)
    await waitForTree(container)
    expect(screen.getByText('Root Node')).toBeInTheDocument()
  }, 120000)

  it('wires typography and layout to the ui-kit variables', async () => {
    const data = [{ value: 'root', label: 'Root Node' }]
    const { container } = renderWithProviders(<Tree data={data} selected={['root']} />)
    const root = await waitForTree(container)

    const textVar = (state: string) =>
      buildComponentCssVarPath(
        'Tree',
        'variants',
        'selection-states',
        state,
        'properties',
        'text',
        'font-family',
      )
    // Each --tree-* variable must resolve to the value of the ui-kit variable it reads.
    const pairs: Array<[string, string]> = [
      ['--tree-selected-font-family', textVar('selected')],
      ['--tree-unselected-font-family', textVar('unselected')],
      ['--tree-indent', getComponentLevelCssVar('Tree', 'indent')],
      ['--tree-button-node-gap', getComponentLevelCssVar('Tree', 'button-node-gap')],
    ]
    const treeStyles = window.getComputedStyle(root)
    const rootStyles = window.getComputedStyle(document.documentElement)
    for (const [treeVar, uikitVar] of pairs) {
      const expected = rootStyles.getPropertyValue(uikitVar).trim()
      expect(expected, uikitVar).not.toBe('')
      expect(treeStyles.getPropertyValue(treeVar).trim(), treeVar).toBe(expected)
    }
  }, 120000)
})
