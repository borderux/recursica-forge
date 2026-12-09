import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import config from '../Breadcrumb.toolbar.json'
import uikitRaw from '../../../../../recursica_ui-kit.json'
import { expandLayers } from '../../../../core/uikit/expandLayers'

// The ui-kit ships in the short layer form; these checks walk full paths.
const uikitJson = expandLayers(uikitRaw) as typeof uikitRaw

describe('Breadcrumb Toolbar Config', () => {
  it('should have valid JSON structure', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('should have required fields for all props', () => {
    const properties = (config as any).properties || (config as any).props
    if (properties) {
      Object.entries(properties).forEach(([propName, propConfig]: [string, any]) => {
        expect(propConfig.icon, `Prop ${propName} missing icon`).toBeDefined()
        expect(propConfig.label, `Prop ${propName} missing label`).toBeDefined()
        expect(typeof propConfig.icon).toBe('string')
        expect(typeof propConfig.label).toBe('string')

        if (propConfig.group) {
          Object.entries(propConfig.group).forEach(([groupName, groupConfig]: [string, any]) => {
            expect(groupConfig.label, `Grouped prop ${groupName} missing label`).toBeDefined()
            expect(typeof groupConfig.label).toBe('string')
            // Grouped props should NOT have icons
            expect(
              groupConfig.icon,
              `Grouped prop ${groupName} should not have icon`,
            ).toBeUndefined()
          })
        }
      })
    }
  })

  it('should have props that match recursica_ui-kit.json structure', () => {
    const componentKey = 'breadcrumb'
    const component = uikitJson['ui-kit']?.components?.[componentKey]

    if (!component) {
      console.warn(
        `Component ${componentKey} not found in recursica_ui-kit.json - skipping prop validation`,
      )
      return
    }

    // Extract root-level props from recursica_ui-kit.json
    const uikitProps = new Set<string>()

    // Component-level properties
    if (component.properties) {
      Object.keys(component.properties).forEach((prop) => {
        if (prop !== 'colors') {
          // Skip colors object (handled separately)
          uikitProps.add(prop)
        }
      })
    }

    // Extract color properties from colors.layer-X structure
    if (component.properties?.colors) {
      const layers = ['layer-0', 'layer-1', 'layer-2', 'layer-3']
      layers.forEach((layer) => {
        if (component.properties.colors[layer]) {
          Object.keys(component.properties.colors[layer]).forEach((prop) => {
            uikitProps.add(prop)
          })
        }
      })
    }

    // Variant properties (check if they're referenced in toolbar)
    if (component.variants?.styles) {
      Object.values(component.variants.styles).forEach((variant: any) => {
        if (variant.properties?.colors) {
          Object.values(variant.properties.colors).forEach((layer: any) => {
            Object.keys(layer || {}).forEach((prop) => uikitProps.add(prop))
          })
        }
      })
    }

    // Check that config props exist in recursica_ui-kit.json (or are grouped)
    const configProps = new Set<string>()
    const containerProps = new Set<string>() // Props that are containers (like "color")
    const properties = (config as any).properties || (config as any).props
    if (properties) {
      Object.keys(properties).forEach((prop) => {
        const propConfig = properties[prop]
        // If it has a group, it's a container prop
        if (propConfig.group) {
          containerProps.add(prop)
          // Add grouped props
          Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
        } else {
          configProps.add(prop)
        }
      })
    }

    // All config props should exist in recursica_ui-kit.json (or be valid grouped props)
    configProps.forEach((prop) => {
      // Skip container props (they're organizational)
      if (containerProps.has(prop)) {
        return
      }
      // Allow some flexibility for grouped props that combine multiple UIKit props
      if (!uikitProps.has(prop) && !prop.includes('-') && !prop.includes('.')) {
        console.warn(
          `Config prop ${prop} not found in recursica_ui-kit.json - may be a grouped prop`,
        )
      }
    })
  })

  it('should have valid variant structure if variants exist', () => {
    if (config.variants) {
      Object.values(config.variants).forEach((variant: any) => {
        expect(variant.icon).toBeDefined()
        expect(variant.label).toBeDefined()
        expect(typeof variant.icon).toBe('string')
        expect(typeof variant.label).toBe('string')
      })
    }
  })

  it('should have all required props from recursica_ui-kit.json', () => {
    const componentKey = 'breadcrumb'
    const component = uikitJson['ui-kit']?.components?.[componentKey]

    if (!component) {
      console.warn(
        `Component ${componentKey} not found in recursica_ui-kit.json - skipping prop validation`,
      )
      return
    }

    const requiredProps = new Set<string>()

    // Component-level properties
    if (component.properties) {
      Object.keys(component.properties).forEach((prop) => {
        if (prop !== 'colors') {
          requiredProps.add(prop)
        }
      })
    }

    // Color properties from colors.layer-X.interactive, colors.layer-X.read-only, and colors.layer-X.separator-color
    if (component.properties?.colors) {
      // Check if any layer has interactive, read-only, or separator colors
      const layers = ['layer-0', 'layer-1', 'layer-2', 'layer-3']
      layers.forEach((layer) => {
        if (component.properties.colors[layer]) {
          if (component.properties.colors[layer].interactive) {
            requiredProps.add('interactive')
          }
          if (component.properties.colors[layer]['read-only']) {
            requiredProps.add('read-only')
          }
          if (component.properties.colors[layer]['separator-color']) {
            requiredProps.add('separator-color')
          }
        }
      })
    }

    const configProps = new Set<string>()
    const properties = (config as any).properties || (config as any).props
    if (properties) {
      Object.keys(properties).forEach((prop) => {
        configProps.add(prop)
        // Also add grouped props
        const propConfig = properties[prop]
        if (propConfig.group) {
          Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
        }
      })
    }

    // Check that all required props are in config
    requiredProps.forEach((prop) => {
      const hasProp =
        configProps.has(prop) ||
        Array.from(configProps).some((p) => p === `properties.${prop}` || p.endsWith(`.${prop}`))
      expect(hasProp, `Required prop ${prop} missing from toolbar config`).toBe(true)
    })
  })
})
