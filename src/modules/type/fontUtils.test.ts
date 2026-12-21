import { afterEach, describe, expect, it, vi } from 'vitest'
import { ensureFontLoaded, getStoredCustomFonts } from './fontUtils'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.head.querySelectorAll('link').forEach((link) => link.remove())
})

/** Holds back the next stylesheet link ensureFontLoaded appends, so a test decides how it ends. */
function captureNextLink(): Promise<HTMLLinkElement> {
  return new Promise((resolve) => {
    const append = document.head.appendChild.bind(document.head)
    vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
      if (node instanceof HTMLLinkElement && node.rel === 'stylesheet') {
        resolve(node)
        return node
      }
      return append(node)
    })
  })
}

describe('ensureFontLoaded', () => {
  it('resolves once its stylesheet loads', async () => {
    await expect(ensureFontLoaded('Inter')).resolves.toBeUndefined()
    expect(document.getElementById('gf-inter')).toBeInstanceOf(HTMLLinkElement)
  })

  it('rejects naming the font and URL when its stylesheet fails to load', async () => {
    const link = captureNextLink()
    const loading = ensureFontLoaded('Not A Font')
    ;(await link).dispatchEvent(new Event('error'))

    await expect(loading).rejects.toThrow(
      /Could not load font "Not A Font" from https:\/\/fonts\.googleapis\.com/,
    )
  })
})

describe('getStoredCustomFonts', () => {
  it('is empty when nothing is stored', () => {
    expect(getStoredCustomFonts()).toEqual([])
  })

  it('throws when the stored list holds something that is not a custom font', () => {
    localStorage.setItem('recursica_custom_fonts', JSON.stringify([{ name: 'Inter' }]))
    expect(() => getStoredCustomFonts()).toThrow(/recursica_custom_fonts/)
  })
})
