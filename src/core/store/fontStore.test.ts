import { afterEach, describe, expect, it } from 'vitest'
import { getDefaultFonts, getStoredFonts, parseStoredFonts } from './fontStore'

afterEach(() => localStorage.clear())

describe('parseStoredFonts', () => {
  it('returns a list of fonts with an id and family', () => {
    const fonts = [{ id: 'primary', family: 'Lexend' }]
    expect(parseStoredFonts(JSON.stringify(fonts))).toEqual(fonts)
  })

  it('throws when the value is not an array', () => {
    expect(() => parseStoredFonts('{"primary":"Lexend"}')).toThrow(/recursica_fonts/)
  })

  it('throws when an entry has no family', () => {
    expect(() => parseStoredFonts('[{"id":"primary"}]')).toThrow(/recursica_fonts/)
  })
})

describe('getStoredFonts', () => {
  it('returns the defaults when nothing is stored', () => {
    expect(getStoredFonts()).toEqual(getDefaultFonts())
  })

  it('throws instead of returning the defaults when the stored list is corrupt', () => {
    localStorage.setItem('recursica_fonts', '[{"id":"primary"}]')
    expect(() => getStoredFonts()).toThrow(/recursica_fonts/)
  })
})
