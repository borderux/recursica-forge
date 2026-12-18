import { describe, it, expect } from 'vitest'
import { buildUIKitVars } from './uikit'
import type { JsonLike } from './tokens'

/**
 * Component elevations are read by the real adapter as `box-shadow: var(<component>_elevation)`,
 * so they must resolve to the brand's whole-shadow variable, not a bare level name.
 */
describe('buildUIKitVars elevation properties', () => {
  const elevationProp = ($value: unknown) => ({
    $value,
    $extensions: { 'recursica.type': 'elevation' },
  })

  const build = (mode: 'light' | 'dark') =>
    buildUIKitVars(
      {} as JsonLike,
      {} as JsonLike,
      {
        'ui-kit': {
          components: {
            'hover-card-popover': {
              properties: { elevation: elevationProp('{brand.elevations.elevation-1}') },
            },
            menu: {
              properties: {
                elevation: elevationProp('{brand.modes.light.elevations.elevation-3}'),
              },
            },
            toast: { properties: { elevation: elevationProp('elevation-2') } },
            tooltip: { properties: { elevation: elevationProp(null) } },
          },
        },
      } as JsonLike,
      mode,
    )

  it('resolves references to the mode-specific shadow variable', () => {
    const vars = build('light')
    expect(
      vars['--recursica_ui-kit_modes_light_components_hover-card-popover_properties_elevation'],
    ).toBe('var(--recursica_brand_modes_light_elevations_elevation-1)')
    expect(vars['--recursica_ui-kit_modes_light_components_menu_properties_elevation']).toBe(
      'var(--recursica_brand_modes_light_elevations_elevation-3)',
    )
  })

  it('uses the mode being built', () => {
    expect(
      build('dark')[
        '--recursica_ui-kit_modes_dark_components_hover-card-popover_properties_elevation'
      ],
    ).toBe('var(--recursica_brand_modes_dark_elevations_elevation-1)')
  })

  it('turns a bare level name into the shadow variable', () => {
    expect(
      build('light')['--recursica_ui-kit_modes_light_components_toast_properties_elevation'],
    ).toBe('var(--recursica_brand_modes_light_elevations_elevation-2)')
  })

  it('maps a null elevation to none', () => {
    expect(
      build('light')['--recursica_ui-kit_modes_light_components_tooltip_properties_elevation'],
    ).toBe('none')
  })
})
