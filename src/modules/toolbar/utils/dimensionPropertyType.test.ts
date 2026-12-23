/**
 * The toolbar picks a dimension control from the live ui-kit: a token reference gets the token
 * slider, a `{value, unit}` the pixel slider, and anything else is an error. The props come from
 * the live ui-kit too, so an imported ui-kit with props the bundled file lacks still classifies.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import uikitRaw from '../../../../recursica_ui-kit.json'
import { expandLayers } from '../../../core/uikit/expandLayers'
import type { JsonObject } from '../../../core/types/json'

let liveUikit: JsonObject
vi.mock('../../../core/store/varsStore', () => ({
  getVarsStore: () => ({ getState: () => ({ uikit: liveUikit }) }),
}))

const {
  parseComponentStructure,
  getDimensionPropertyType,
  getDimensionCategoryFromValue,
  VARIANT_PROP_TO_CATEGORY,
} = await import('./componentToolbarUtils')

/**
 * The variants a prop's own path selects, keyed the way the toolbar keys them: by the variant
 * prop names `parseComponentStructure` reports.
 */
function variantsOf(path: string[], variantProps: string[]): Record<string, string> {
  const selected: Record<string, string> = {}
  for (const prop of variantProps) {
    const category = VARIANT_PROP_TO_CATEGORY[prop]
    const at = path.indexOf(category)
    if (at >= 0 && at < path.length - 1) selected[prop] = path[at + 1]
  }
  return selected
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/** Adds `name` with `$value` to the button's small size in the live ui-kit, returning its path. */
function addButtonDimension(name: string, $value: unknown): string[] {
  const sizes = (liveUikit['ui-kit'] as JsonObject).components as JsonObject
  const small = (
    (((sizes.button as JsonObject).variants as JsonObject).sizes as JsonObject).small as JsonObject
  ).properties as JsonObject
  small[name] = { $type: 'dimension', $value } as JsonObject
  return ['variants', 'sizes', 'small', 'properties', name]
}

describe('dimension property type', () => {
  beforeEach(() => {
    liveUikit = expandLayers(clone(uikitRaw as JsonObject))
  })

  it('classifies every dimension prop in the bundled ui-kit', () => {
    const components = Object.keys((liveUikit['ui-kit'] as JsonObject).components as JsonObject)
    let count = 0
    for (const component of components) {
      const { props, variants } = parseComponentStructure(component, liveUikit)
      const variantProps = variants.map((v) => v.propName)
      const all = props.flatMap((p) => [
        p,
        ...(p.borderProps ? [...p.borderProps.values()] : []),
        ...(p.thumbProps ? [...p.thumbProps.values()] : []),
      ])
      for (const prop of all.filter((p) => p.type === 'dimension')) {
        count++
        const type = getDimensionPropertyType(
          component,
          prop.path,
          variantsOf(prop.path, variantProps),
          prop.sourceComponent,
        )
        expect(['token', 'px']).toContain(type)
      }
    }
    expect(count).toBeGreaterThan(500)
  })

  it('reads props that exist only in the live ui-kit', () => {
    const tokenPath = addButtonDimension('imported-gap', '{brand.dimensions.general.md}')
    const pxPath = addButtonDimension('imported-width', { value: 3, unit: 'px' })
    const variants = { size: 'small' }

    expect(getDimensionPropertyType('Button', tokenPath, variants)).toBe('token')
    expect(getDimensionCategoryFromValue('Button', tokenPath, variants)).toBe('general')
    expect(getDimensionPropertyType('Button', pxPath, variants)).toBe('px')
  })

  it('throws, naming the path, when the value is neither a reference nor a {value, unit}', () => {
    const path = addButtonDimension('broken', '12px')
    expect(() => getDimensionPropertyType('Button', path, { size: 'small' })).toThrow(
      /variants\.sizes\.small\.properties\.broken/,
    )
  })

  it('throws when the path has no dimension', () => {
    expect(() =>
      getDimensionPropertyType('Button', ['variants', 'sizes', 'small', 'properties', 'missing'], {
        size: 'small',
      }),
    ).toThrow(/"button" has no dimension at variants\.sizes\.small\.properties\.missing/)
  })

  it('throws when the component is missing', () => {
    expect(() => getDimensionPropertyType('Nothing', ['properties', 'gap'])).toThrow(
      /no component "nothing"/,
    )
  })
})
