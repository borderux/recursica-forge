import { afterEach, describe, expect, it } from 'vitest'
import { clearSavedData } from './clearSavedData'

afterEach(() => localStorage.clear())

describe('clearSavedData', () => {
  it("removes every Forge key and leaves other sites' keys alone", () => {
    localStorage.setItem('recursica_fonts', 'not json')
    localStorage.setItem('recursica_tokens_edited', '{}')
    localStorage.setItem('recursica-css-audit-auto-run', 'true')
    localStorage.setItem('recursica:mantine-adapter', 'local')
    localStorage.setItem('unrelated', 'keep')

    expect(clearSavedData().sort()).toEqual([
      'recursica-css-audit-auto-run',
      'recursica:mantine-adapter',
      'recursica_fonts',
      'recursica_tokens_edited',
    ])
    expect(localStorage.length).toBe(1)
    expect(localStorage.getItem('unrelated')).toBe('keep')
  })
})
