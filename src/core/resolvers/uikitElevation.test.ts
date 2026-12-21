import { describe, it, expect } from 'vitest'
import { buildUIKitVars } from './uikit'
import type { JsonLike } from './tokens'

const elevationToken = (value: string | null) => ({
  $value: value,
  $extensions: { 'recursica.type': 'elevation' },
})

const uikit: JsonLike = {
  'ui-kit': {
    components: {
      chip: {
        properties: {
          'elevation-a': elevationToken('{brand.elevations.elevation-1}'),
          'elevation-b': elevationToken('{brand.modes.dark.elevations.elevation-3}'),
          'elevation-c': elevationToken('elevation-2'),
          'elevation-d': elevationToken(null),
        },
      },
    },
  },
}

describe('buildUIKitVars elevation properties', () => {
  // The adapter reads these straight into `box-shadow`, so each must be a shadow (a reference
  // to the composite elevation var), never a bare name like "elevation-1".
  it('points each elevation at the composite shadow var for the current mode', () => {
    const vars = buildUIKitVars({}, {}, uikit, 'light')
    const name = (prop: string) =>
      `--recursica_ui-kit_modes_light_components_chip_properties_${prop}`

    expect(vars[name('elevation-a')]).toBe(
      'var(--recursica_brand_modes_light_elevations_elevation-1)',
    )
    expect(vars[name('elevation-b')]).toBe(
      'var(--recursica_brand_modes_light_elevations_elevation-3)',
    )
    expect(vars[name('elevation-c')]).toBe(
      'var(--recursica_brand_modes_light_elevations_elevation-2)',
    )
    expect(vars[name('elevation-d')]).toBe('none')
  })

  it('uses the dark composite in dark mode', () => {
    const vars = buildUIKitVars({}, {}, uikit, 'dark')
    expect(vars['--recursica_ui-kit_modes_dark_components_chip_properties_elevation-a']).toBe(
      'var(--recursica_brand_modes_dark_elevations_elevation-1)',
    )
  })
})
