import { describe, it, expect } from 'vitest'
import config from '../Breadcrumb.toolbar.json'
import uikitRaw from '../../../../../recursica_ui-kit.json'
import { expandLayers } from '../../../../core/uikit/expandLayers'
import { objectAt } from '../../../../core/types/json'
import { type ToolbarConfigShape, propertiesOf, propsMissingFromUiKit } from './toolbarConfigShape'

// The ui-kit ships in the short layer form; these checks walk full paths.
const uikitJson = expandLayers(uikitRaw)
const toolbarConfig: ToolbarConfigShape = config

describe('Breadcrumb Toolbar Config', () => {
  it('should have valid JSON structure', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('should have required fields for all props', () => {
    const properties = propertiesOf(toolbarConfig)
    Object.entries(properties).forEach(([propName, propConfig]) => {
      expect(propConfig.icon, `Prop ${propName} missing icon`).toBeDefined()
      expect(propConfig.label, `Prop ${propName} missing label`).toBeDefined()
      expect(typeof propConfig.icon).toBe('string')
      expect(typeof propConfig.label).toBe('string')

      if (propConfig.group) {
        Object.entries(propConfig.group).forEach(([groupName, groupConfig]) => {
          expect(groupConfig.label, `Grouped prop ${groupName} missing label`).toBeDefined()
          expect(typeof groupConfig.label).toBe('string')
          // Grouped props should NOT have icons
          expect(groupConfig.icon, `Grouped prop ${groupName} should not have icon`).toBeUndefined()
        })
      }
    })
  })

  it('should only have props that name properties in recursica_ui-kit.json', () => {
    expect(propsMissingFromUiKit(toolbarConfig, uikitJson, 'breadcrumb')).toEqual([])
  })

  it('should have valid variant structure if variants exist', () => {
    if (toolbarConfig.variants) {
      Object.values(toolbarConfig.variants).forEach((variant) => {
        expect(variant.icon).toBeDefined()
        expect(variant.label).toBeDefined()
        expect(typeof variant.icon).toBe('string')
        expect(typeof variant.label).toBe('string')
      })
    }
  })

  it('should have all required props from recursica_ui-kit.json', () => {
    const componentKey = 'breadcrumb'
    const component = objectAt(uikitJson, 'ui-kit', 'components', componentKey)

    if (!component) throw new Error(`Component ${componentKey} not found in recursica_ui-kit.json`)

    const requiredProps = new Set<string>()

    // Component-level properties
    const componentProperties = objectAt(component, 'properties')
    if (componentProperties) {
      Object.keys(componentProperties).forEach((prop) => {
        if (prop !== 'colors') {
          requiredProps.add(prop)
        }
      })
    }

    // Color properties from colors.layer-X.interactive, colors.layer-X.read-only, and colors.layer-X.separator-color
    const componentColors = objectAt(component, 'properties', 'colors')
    if (componentColors) {
      // Check if any layer has interactive, read-only, or separator colors
      const layers = ['layer-0', 'layer-1', 'layer-2', 'layer-3']
      layers.forEach((layer) => {
        const layerColors = objectAt(componentColors, layer)
        if (layerColors) {
          if (layerColors.interactive) {
            requiredProps.add('interactive')
          }
          if (layerColors['read-only']) {
            requiredProps.add('read-only')
          }
          if (layerColors['separator-color']) {
            requiredProps.add('separator-color')
          }
        }
      })
    }

    const configProps = new Set<string>()
    const properties = propertiesOf(toolbarConfig)
    Object.keys(properties).forEach((prop) => {
      configProps.add(prop)
      // Also add grouped props
      const propConfig = properties[prop]
      if (propConfig.group) {
        Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
      }
    })

    // Check that all required props are in config
    requiredProps.forEach((prop) => {
      const hasProp =
        configProps.has(prop) ||
        Array.from(configProps).some((p) => p === `properties.${prop}` || p.endsWith(`.${prop}`))
      expect(hasProp, `Required prop ${prop} missing from toolbar config`).toBe(true)
    })
  })
})
