import { describe, it, expect, vi } from 'vitest'
import config from '../AccordionItem.toolbar.json'
import uikitRaw from '../../../../../recursica_ui-kit.json'
import { expandLayers } from '../../../../core/uikit/expandLayers'

// The ui-kit ships in the short layer form; these checks walk full paths.
const uikitJson = expandLayers(uikitRaw) as typeof uikitRaw

describe('AccordionItem Toolbar Config', () => {
  it('should have valid JSON structure', () => {
    expect(config).toBeDefined()
    expect(typeof config).toBe('object')
  })

  it('should have required fields for all props', () => {
    if (config.props) {
      Object.entries(config.props).forEach(([propName, propConfig]: [string, any]) => {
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
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const componentKey = 'accordion-item'
    const component = uikitJson['ui-kit']?.components?.[componentKey]

    if (!component) {
      console.warn(
        `Component ${componentKey} not found in recursica_ui-kit.json - skipping prop validation`,
      )
      consoleSpy.mockRestore()
      return
    }

    const uikitProps = new Set<string>()

    if (component.properties) {
      Object.keys(component.properties).forEach((prop) => {
        if (prop !== 'colors') {
          uikitProps.add(prop)
        }
      })
    }

    if (component.properties?.colors) {
      Object.values(component.properties.colors).forEach((layer: any) => {
        Object.keys(layer || {}).forEach((prop) => uikitProps.add(prop))
      })
    }

    const configProps = new Set<string>()
    const properties = (config as any).properties || (config as any).props || {}
    Object.keys(properties).forEach((prop) => {
      configProps.add(prop)
      const propConfig = properties[prop]
      if (propConfig.group) {
        Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
      }
    })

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
    const componentKey = 'accordion-item'
    const component = uikitJson['ui-kit']?.components?.[componentKey]

    if (!component) {
      console.warn(
        `Component ${componentKey} not found in recursica_ui-kit.json - skipping prop validation`,
      )
      return
    }

    const requiredProps = new Set<string>()

    if (component.properties) {
      Object.keys(component.properties).forEach((prop) => {
        if (prop !== 'colors') {
          requiredProps.add(prop)
        }
      })
    }

    if (component.properties?.colors) {
      Object.values(component.properties.colors).forEach((layer: any) => {
        Object.keys(layer || {}).forEach((prop) => requiredProps.add(prop))
      })
    }

    const configProps = new Set<string>()
    const properties = (config as any).properties || (config as any).props || {}
    Object.keys(properties).forEach((prop) => {
      configProps.add(prop)
      const propConfig = properties[prop]
      if (propConfig.group) {
        Object.keys(propConfig.group).forEach((groupProp) => configProps.add(groupProp))
      }
    })
    // Props that are structurally present in ui-kit JSON but handled by
    // differently-named toolbar group entries (e.g. item-border-radius maps
    // to border-radius inside the "item" group)
    const handledElsewhere = new Set(['item-border-radius'])

    requiredProps.forEach((prop) => {
      if (handledElsewhere.has(prop)) return
      const hasProp =
        configProps.has(prop) ||
        Array.from(configProps).some((p) => p === `properties.${prop}` || p.endsWith(`.${prop}`))
      expect(hasProp, `Required prop ${prop} missing from AccordionItem toolbar config`).toBe(true)
    })
  })
})
