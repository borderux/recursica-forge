import { describe, it, expect } from 'vitest'
import uikit from '../../../recursica_ui-kit.json'
import { objectAt } from '../../core/types/json'
import { getComponentSections } from './componentSections'
import { componentNameToSlug, slugToComponentName, uikitKeyToSlug } from './componentUrlUtils'

describe('uikitKeyToSlug', () => {
  const pageSlugs = new Set(getComponentSections('light').map((s) => componentNameToSlug(s.name)))
  const keys = Object.keys(objectAt(uikit, 'ui-kit', 'components') ?? {})

  it.each(keys)('links ui-kit component %s to a page that exists', (key) => {
    expect(pageSlugs).toContain(uikitKeyToSlug(key))
  })

  it('round-trips each page slug through the name the detail page looks up', () => {
    for (const slug of pageSlugs) {
      expect(componentNameToSlug(slugToComponentName(slug))).toBe(slug)
    }
  })
})
