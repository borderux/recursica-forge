/**
 * Toolbar Props Integration Tests - Loader (local adapter)
 *
 * The Loader reads its colour from `properties.indicator-color` and its size, stroke and radius
 * from `variants.sizes.<size>`. These check that each reaches the rendered loader, and that a
 * toolbar edit (a CSS variable write) does too.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, waitFor, act } from '@testing-library/react'
import { UnifiedThemeProvider } from '../../providers/UnifiedThemeProvider'
import { UiKitProvider } from '../../../modules/uikit/UiKitProvider'
import { ThemeModeProvider } from '../../../modules/theme/ThemeModeProvider'
import { Loader } from '../Loader'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { buildComponentCssVarPath } from '../../utils/cssVarNames'

const sizeVar = (size: string, prop: string) =>
  buildComponentCssVarPath('Loader', 'variants', 'sizes', size, 'properties', prop)
const indicatorColorVar = buildComponentCssVarPath('Loader', 'properties', 'indicator-color')

/** A variable's value on the document root, as the browser resolves it. */
const rootValue = (name: string) =>
  window.getComputedStyle(document.documentElement).getPropertyValue(name).trim()

describe('Loader Toolbar Props Integration', () => {
  beforeEach(() => {
    document.documentElement.style.cssText = ''
  })

  afterEach(() => {
    document.documentElement.style.cssText = ''
  })

  const renderLoader = async (size: 'small' | 'default' | 'large') => {
    let container: HTMLElement
    await act(async () => {
      container = render(
        <UiKitProvider>
          <ThemeModeProvider>
            <UnifiedThemeProvider>
              <Loader size={size} />
            </UnifiedThemeProvider>
          </ThemeModeProvider>
        </UiKitProvider>,
      ).container
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    return waitFor(
      () => {
        const loader = container.querySelector<HTMLElement>('.recursica-loader')
        if (!loader) throw new Error('Loader not found')
        return loader
      },
      { timeout: 20000 },
    )
  }

  /** The oval loader's wrapper (carries the stroke) and Mantine root (size and colour). */
  const oval = (loader: HTMLElement) => {
    const wrapper = loader.querySelector<HTMLElement>('.recursica-loader-oval')
    const root = wrapper?.querySelector<HTMLElement>('.mantine-Loader-root')
    if (!wrapper || !root) throw new Error('Oval loader not rendered')
    return { wrapper, root }
  }

  it('renders the oval, bars and dots loaders', async () => {
    const loader = await renderLoader('default')
    expect(loader.querySelectorAll('.recursica-loader-item')).toHaveLength(3)
  })

  for (const size of ['small', 'default', 'large'] as const) {
    it(`takes its ${size} size, stroke and colour from the ui-kit`, async () => {
      const loader = await renderLoader(size)
      const { wrapper, root } = oval(loader)

      const sizePx = parseInt(rootValue(sizeVar(size, 'size')), 10)
      const stroke = rootValue(sizeVar(size, 'thickness-size'))
      const color = rootValue(indicatorColorVar)
      expect(sizePx).toBeGreaterThan(0)
      expect(stroke).not.toBe('')
      expect(color).not.toBe('')

      expect(window.getComputedStyle(wrapper).getPropertyValue('--rl-stroke').trim()).toBe(stroke)
      expect(root.style.getPropertyValue('--loader-size')).toContain(`${sizePx / 16}rem`)
      expect(window.getComputedStyle(root).getPropertyValue('--loader-color').trim()).toBe(color)
    })
  }

  it('follows a toolbar edit to the stroke and size', async () => {
    const loader = await renderLoader('default')

    await act(async () => {
      updateCssVar(sizeVar('default', 'thickness-size'), '7px')
      updateCssVar(sizeVar('default', 'size'), '64px')
    })

    await waitFor(() => {
      const { wrapper, root } = oval(loader)
      expect(window.getComputedStyle(wrapper).getPropertyValue('--rl-stroke').trim()).toBe('7px')
      expect(root.style.getPropertyValue('--loader-size')).toContain('4rem')
    })
  })
})
