/**
 * Reset rebuilds a component from the pristine or the imported ui-kit. Both must be in the
 * expanded four-layer form the store uses: the bundled file and imported files may be written in
 * the short `layers` form, and a component copied from that form produces CSS variables
 * (`..._colors_layers_layer-0_...`) that nothing reads, so the preview loses every per-layer value.
 */

import { describe, it, expect, afterEach, beforeAll } from 'vitest'
import { getVarsStore } from './varsStore'
import { LAYERS, LAYERS_KEY } from '../uikit/expandLayers'
import uikitJson from '../../../recursica_ui-kit.json'
import { objectAt, type JsonLike } from '../types/json'

const IMPORTED_UIKIT_KEY = 'recursica_uikit_imported'

function cardGroup(uikit: JsonLike, group: 'colors' | 'borders' | 'elevations') {
  const components = objectAt(uikit, 'ui-kit', 'components') ?? objectAt(uikit, 'components')
  return objectAt(components, 'card', 'properties', group)
}

function expectExpanded(uikit: JsonLike) {
  for (const group of ['colors', 'borders', 'elevations'] as const) {
    const node = cardGroup(uikit, group)
    expect(node, group).toBeDefined()
    expect(Object.keys(node ?? {}), group).not.toContain(LAYERS_KEY)
    for (const layer of LAYERS)
      expect(Object.keys(node ?? {}), `${group} ${layer}`).toContain(layer)
  }
}

describe('Reset sources', () => {
  // Building the store runs the first full CSS variable pass, which is slow in the test DOM.
  beforeAll(() => {
    getVarsStore()
  }, 180_000)

  afterEach(() => localStorage.removeItem(IMPORTED_UIKIT_KEY))

  it('the bundled ui-kit writes Card layers in the short form', () => {
    expect(Object.keys(cardGroup(uikitJson, 'colors') ?? {})).toContain(LAYERS_KEY)
  })

  it('getPristineUikit returns all four Card layers', () => {
    expectExpanded(getVarsStore().getPristineUikit())
  })

  it('getImportedUikit expands an import stored in the short form', () => {
    localStorage.setItem(IMPORTED_UIKIT_KEY, JSON.stringify(uikitJson))
    expectExpanded(getVarsStore().getImportedUikit())
  })
})
