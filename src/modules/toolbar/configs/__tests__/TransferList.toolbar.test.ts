import { describe, it, expect, vi } from 'vitest'
import config from '../TransferList.toolbar.json'
import uikitRaw from '../../../../../recursica_ui-kit.json'
import { expandLayers } from '../../../../core/uikit/expandLayers'
import { objectAt } from '../../../../core/types/json'
import { type ToolbarConfigShape, type ToolbarPropShape, propertiesOf } from './toolbarConfigShape'

// The ui-kit ships in the short layer form; these checks walk full paths.
const uikitJson = expandLayers(uikitRaw)
const toolbarConfig: ToolbarConfigShape = config

describe('TransferList Toolbar Config', () => {
  it('should have valid JSON structure', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('should have required fields for all props', () => {
    const properties = propertiesOf(toolbarConfig)
    if (properties) {
      Object.entries(properties).forEach(([propName, propConfig]) => {
        expect(propConfig.icon, `Prop ${propName} missing icon`).toBeDefined()
        expect(propConfig.label, `Prop ${propName} missing label`).toBeDefined()
        expect(typeof propConfig.icon).toBe('string')
        expect(typeof propConfig.label).toBe('string')

        if (propConfig.group) {
          Object.entries(propConfig.group).forEach(([groupName, groupConfig]) => {
            expect(groupConfig.label, `Grouped prop ${groupName} missing label`).toBeDefined()
            expect(typeof groupConfig.label).toBe('string')
          })
        }
      })
    }
  })

  it('should have variants with states config', () => {
    expect(config.variants).toBeDefined()
    expect(config.variants.states).toBeDefined()
    expect(config.variants.states.icon).toBe('diamonds-four')
    expect(config.variants.states.label).toBe('State')
  })

  it('should have props that match recursica_ui-kit.json structure', () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const componentKey = 'transfer-list'
    const component = objectAt(uikitJson, 'ui-kit', 'components', componentKey)

    if (!component) {
      console.warn(
        `Component ${componentKey} not found in recursica_ui-kit.json - skipping prop validation`,
      )
      consoleSpy.mockRestore()
      return
    }

    const uikitProps = new Set<string>()

    // Add component-level properties
    const componentProperties = objectAt(component, 'properties')
    if (componentProperties) {
      Object.keys(componentProperties).forEach((prop) => {
        if (prop !== 'colors') {
          uikitProps.add(prop)
        }
      })
    }

    // Add color properties from any layer
    const componentColors = objectAt(component, 'properties', 'colors')
    if (componentColors) {
      Object.values(componentColors).forEach((layer) => {
        Object.keys(objectAt(layer) ?? {}).forEach((prop) => uikitProps.add(prop))
      })
    }

    // Add variant state properties
    const states = objectAt(component, 'variants', 'states')
    if (states) {
      Object.values(states).forEach((state) => {
        const stateColors = objectAt(state, 'properties', 'colors')
        if (stateColors) {
          Object.values(stateColors).forEach((layer) => {
            Object.keys(objectAt(layer) ?? {}).forEach((prop) => uikitProps.add(prop))
          })
        }
        const stateProperties = objectAt(state, 'properties')
        if (stateProperties) {
          Object.keys(stateProperties).forEach((prop) => {
            if (prop !== 'colors') {
              uikitProps.add(prop)
            }
          })
        }
      })
    }

    const configProps = new Set<string>()
    const properties = propertiesOf(toolbarConfig)
    if (properties) {
      Object.keys(properties).forEach((prop) => {
        configProps.add(prop)
        const propConfig = properties[prop]
        if (propConfig.group) {
          Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
        }
      })
    }

    configProps.forEach((prop) => {
      if (!uikitProps.has(prop) && !prop.includes('-') && !prop.includes('.')) {
        console.warn(
          `Config prop ${prop} not found in recursica_ui-kit.json - may be a grouped prop`,
        )
      }
    })
    consoleSpy.mockRestore()
  })

  it('should have all required props from recursica_ui-kit.json', () => {
    const componentKey = 'transfer-list'
    const component = objectAt(uikitJson, 'ui-kit', 'components', componentKey)

    if (!component) {
      console.warn(
        `Component ${componentKey} not found in recursica_ui-kit.json - skipping prop validation`,
      )
      return
    }

    const requiredProps = new Set<string>()

    // Add component-level properties
    const componentProperties = objectAt(component, 'properties')
    if (componentProperties) {
      Object.keys(componentProperties).forEach((prop) => {
        if (prop !== 'colors') {
          requiredProps.add(prop)
        }
      })
    }

    // Add color properties from any layer
    const defaultColors = objectAt(
      component,
      'variants',
      'states',
      'default',
      'properties',
      'colors',
    )
    if (defaultColors) {
      Object.values(defaultColors).forEach((layer) => {
        Object.keys(objectAt(layer) ?? {}).forEach((prop) => requiredProps.add(prop))
      })
    }

    const configProps = new Set<string>()
    const properties = propertiesOf(toolbarConfig)
    if (properties) {
      Object.keys(properties).forEach((prop) => {
        configProps.add(prop)
        const propConfig = properties[prop]
        if (propConfig.group) {
          Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
        }
      })
    }

    requiredProps.forEach((prop) => {
      const hasProp =
        configProps.has(prop) ||
        Array.from(configProps).some((p) => p === `properties.${prop}` || p.endsWith(`.${prop}`))
      expect(hasProp, `Required prop ${prop} missing from TransferList toolbar config`).toBe(true)
    })
  })

  const getGroupProp = (group: ToolbarPropShape['group'], key: string) => {
    if (!group) return undefined
    const exact = group[key]
    if (exact !== undefined) return exact
    const matchedKey = Object.keys(group).find(
      (k) =>
        k === key ||
        k.endsWith(`.${key}`) ||
        k.endsWith(`-${key}`) ||
        (key === 'background' && k.endsWith('.background-color')),
    )
    return matchedKey ? group[matchedKey] : undefined
  }

  it('should have box group with the expected sub-props', () => {
    const properties = propertiesOf(toolbarConfig)
    const boxConfig = properties.box
    expect(boxConfig).toBeDefined()
    expect(boxConfig.group).toBeDefined()
    expect(getGroupProp(boxConfig.group, 'background')).toBeDefined()
    expect(getGroupProp(boxConfig.group, 'header-color')).toBeDefined()
  })

  it('should have type-styles group with the expected sub-props', () => {
    const properties = propertiesOf(toolbarConfig)
    const typeStylesConfig = properties['type-styles']
    expect(typeStylesConfig).toBeDefined()
    expect(typeStylesConfig.group).toBeDefined()
    expect(getGroupProp(typeStylesConfig.group, 'header-style')).toBeDefined()
  })

  it('should have border group with the expected sub-props', () => {
    const properties = propertiesOf(toolbarConfig)
    const borderConfig = properties.border
    expect(borderConfig).toBeDefined()
    expect(borderConfig.group).toBeDefined()
    expect(getGroupProp(borderConfig.group, 'border-size')).toBeDefined()
    expect(getGroupProp(borderConfig.group, 'border-radius')).toBeDefined()
    expect(getGroupProp(borderConfig.group, 'border-color')).toBeDefined()
  })

  it('should have dimensions group with the expected sub-props', () => {
    const properties = propertiesOf(toolbarConfig)
    const dimensionsConfig = properties.dimensions
    expect(dimensionsConfig).toBeDefined()
    expect(dimensionsConfig.group).toBeDefined()
    expect(getGroupProp(dimensionsConfig.group, 'gap')).toBeDefined()
    expect(getGroupProp(dimensionsConfig.group, 'title-filter-gap')).toBeDefined()
    expect(getGroupProp(dimensionsConfig.group, 'filter-items-gap')).toBeDefined()
    expect(getGroupProp(dimensionsConfig.group, 'height')).toBeDefined()
    expect(getGroupProp(dimensionsConfig.group, 'width')).toBeDefined()
  })

  it('should have padding group with the expected sub-props', () => {
    const properties = propertiesOf(toolbarConfig)
    const paddingConfig = properties.padding
    expect(paddingConfig).toBeDefined()
    expect(paddingConfig.group).toBeDefined()
    expect(getGroupProp(paddingConfig.group, 'horizontal-padding')).toBeDefined()
    expect(getGroupProp(paddingConfig.group, 'vertical-padding')).toBeDefined()
  })
})
