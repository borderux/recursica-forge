import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { buildPaletteVars } from './palettes'
import type { JsonLike } from './tokens'

describe('buildPaletteVars', () => {
  const mockTokens: JsonLike = {
    tokens: {
      color: {
        gray: {
          '000': { $value: '#ffffff' },
          '050': { $value: '#f5f5f5' },
          '100': { $value: '#e0e0e0' },
          '500': { $value: '#808080' },
          '900': { $value: '#000000' },
        },
      },
      opacity: {
        solid: { $value: 1 },
        smoky: { $value: 0.5 },
      },
    },
  }

  const mockTheme: JsonLike = {
    brand: {
      modes: {
        light: {
          palettes: {
            'core-colors': {
              $type: 'color',
              $value: {
                black: '{tokens.colors.scale-02.900}',
                white: '{tokens.colors.scale-02.000}',
                alert: '{tokens.colors.scale-02.900}',
                success: '{tokens.colors.scale-02.900}',
                warning: '{tokens.colors.scale-02.900}',
                interactive: {
                  default: {
                    tone: { $value: '{tokens.colors.scale-02.500}' },
                    'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                  },
                  hover: {
                    tone: { $value: '{tokens.colors.scale-02.600}' },
                    'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                  },
                },
              },
            },
            neutral: {
              '500': {
                color: {
                  tone: { $value: '{tokens.colors.scale-02.500}' },
                  'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                },
              },
              '900': {
                color: {
                  tone: { $value: '{tokens.colors.scale-02.900}' },
                  'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                },
              },
            },
          },
          'text-emphasis': {
            high: { $value: '{tokens.opacities.solid}' },
            low: { $value: '{tokens.opacities.smoky}' },
          },
          state: {
            disabled: { $value: '{tokens.opacities.smoky}' },
            overlay: {
              color: { $value: '{tokens.colors.scale-02.900}' },
              opacity: { $value: '{tokens.opacities.smoky}' },
            },
          },
        },
        dark: {
          palettes: {
            'core-colors': {
              $type: 'color',
              $value: {
                black: '{tokens.colors.scale-02.000}',
                white: '{tokens.colors.scale-02.900}',
                alert: '{tokens.colors.scale-02.000}',
                success: '{tokens.colors.scale-02.000}',
                warning: '{tokens.colors.scale-02.000}',
                interactive: {
                  default: {
                    tone: { $value: '{tokens.colors.scale-02.500}' },
                    'on-tone': { $value: '{tokens.colors.scale-02.900}' },
                  },
                  hover: {
                    tone: { $value: '{tokens.colors.scale-02.400}' },
                    'on-tone': { $value: '{tokens.colors.scale-02.900}' },
                  },
                },
              },
            },
            neutral: {
              '500': {
                color: {
                  tone: { $value: '{tokens.colors.scale-02.500}' },
                  'on-tone': { $value: '{tokens.colors.scale-02.900}' },
                },
              },
            },
          },
        },
      },
    },
  }

  beforeEach(() => {
    // Clear localStorage before each test
    if (typeof window !== 'undefined') {
      localStorage.clear()
    }
  })

  afterEach(() => {
    // Clear localStorage after each test
    if (typeof window !== 'undefined') {
      localStorage.clear()
    }
  })

  it('should generate palette CSS variables for light mode', () => {
    const vars = buildPaletteVars(mockTokens, mockTheme, 'Light')

    // Note: core-colors are not directly converted to CSS vars in buildPaletteVars
    // They are referenced when needed but not generated as standalone vars

    // Check neutral palette (using modes segment in path)
    expect(vars['--recursica_brand_modes_light_palettes_neutral_500_color_tone']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_palettes_neutral_500_color_on-tone']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_palettes_neutral_900_color_tone']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_palettes_neutral_900_color_on-tone']).toBeDefined()
  })

  it('should generate palette CSS variables for dark mode', () => {
    const vars = buildPaletteVars(mockTokens, mockTheme, 'Dark')

    // Note: core-colors are not directly converted to CSS vars in buildPaletteVars

    // Check neutral palette (using modes segment in path)
    expect(vars['--recursica_brand_modes_dark_palettes_neutral_500_color_tone']).toBeDefined()
    expect(vars['--recursica_brand_modes_dark_palettes_neutral_500_color_on-tone']).toBeDefined()
  })

  it('should generate text emphasis variables', () => {
    const vars = buildPaletteVars(mockTokens, mockTheme, 'Light')

    expect(vars['--recursica_brand_modes_light_text-emphasis_high']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_text-emphasis_low']).toBeDefined()
  })

  it('should generate state variables', () => {
    const vars = buildPaletteVars(mockTokens, mockTheme, 'Light')

    expect(vars['--recursica_brand_modes_light_states_disabled']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_hover_color']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_hover_opacity']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_focus_color']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_focus_border-size']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_focus_margin']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_focus_blur']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_overlay_opacity']).toBeDefined()
    expect(vars['--recursica_brand_modes_light_states_overlay_color']).toBeDefined()
  })

  it('should handle interactive core colors structure', () => {
    const vars = buildPaletteVars(mockTokens, mockTheme, 'Light')

    // Note: core-colors including interactive are not directly converted to CSS vars
    // They are referenced when needed. The function should still process without errors.
    expect(vars).toBeDefined()
    expect(typeof vars).toBe('object')
    // Should have generated other palette vars
    expect(Object.keys(vars).length).toBeGreaterThan(0)
  })

  it('should generate primary-tone variables when default level exists', () => {
    const themeWithDefault: JsonLike = {
      brand: {
        modes: {
          light: {
            palettes: {
              neutral: {
                default: {
                  color: {
                    tone: { $value: '{tokens.colors.scale-02.500}' },
                    'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                  },
                },
              },
            },
          },
        },
      },
    }

    const vars = buildPaletteVars(mockTokens, themeWithDefault, 'Light')

    // Should create primary-tone from default
    expect(vars['--recursica_brand_modes_light_palettes_neutral_primary_color_tone']).toBeDefined()
    expect(
      vars['--recursica_brand_modes_light_palettes_neutral_primary_color_on-tone'],
    ).toBeDefined()
  })

  it('should handle empty palettes gracefully', () => {
    const emptyTheme: JsonLike = {
      brand: {
        modes: {
          light: {
            palettes: {},
          },
        },
      },
    }

    const vars = buildPaletteVars(mockTokens, emptyTheme, 'Light')
    expect(vars).toBeDefined()
    expect(typeof vars).toBe('object')
  })

  it('should handle theme without brand wrapper', () => {
    const themeWithoutBrand: JsonLike = {
      modes: {
        light: {
          palettes: {
            neutral: {
              '500': {
                color: {
                  tone: { $value: '{tokens.colors.scale-02.500}' },
                  'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                },
              },
            },
          },
        },
      },
    }

    const vars = buildPaletteVars(mockTokens, themeWithoutBrand, 'Light')
    expect(vars['--recursica_brand_modes_light_palettes_neutral_500_color_tone']).toBeDefined()
  })

  it('should handle missing text-emphasis gracefully', () => {
    const themeWithoutEmphasis: JsonLike = {
      brand: {
        modes: {
          light: {
            palettes: {
              neutral: {
                '500': {
                  color: {
                    tone: { $value: '{tokens.colors.scale-02.500}' },
                    'on-tone': { $value: '{tokens.colors.scale-02.000}' },
                  },
                },
              },
            },
          },
        },
      },
    }

    const vars = buildPaletteVars(mockTokens, themeWithoutEmphasis, 'Light')
    // Should not throw, but may or may not have text-emphasis vars
    expect(vars).toBeDefined()
  })

  it('should use token references in CSS variables', () => {
    const vars = buildPaletteVars(mockTokens, mockTheme, 'Light')

    // Variables should reference tokens via CSS vars
    const toneVar = vars['--recursica_brand_modes_light_palettes_neutral_500_color_tone']
    expect(toneVar).toBeDefined()
    // The variable should either be a CSS var reference or contain a token reference
    if (typeof toneVar === 'string') {
      expect(toneVar).toMatch(
        /var\(--recursica_(tokens_colors_scale-02_|brand_modes_light_palettes_core_)/,
      )
    }
  })
})
