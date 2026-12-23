import uikitJson from '../../../recursica_ui-kit.json'
import { isDtcgToken, isJsonObject, objectAt, type JsonValue } from '../../core/types/json'
import { toCssVarName } from '../../components/utils/cssVarNames'

export interface ComponentCssVar {
  path: string
  cssVar: string
  value: JsonValue | undefined
  type: string
}

/**
 * Extracts all CSS variables for a component from recursica_ui-kit.json
 */
export function getComponentCssVars(
  componentName: string,
  mode: 'light' | 'dark',
): ComponentCssVar[] {
  const componentKey = componentName.toLowerCase().replace(/\s+/g, '-')
  const component = objectAt(uikitJson, 'ui-kit', 'components', componentKey)

  if (!component) return []

  const vars: ComponentCssVar[] = []

  function traverse(obj: JsonValue | undefined, prefix: string[]): void {
    if (!isJsonObject(obj)) return

    Object.entries(obj).forEach(([key, value]) => {
      if (key.startsWith('$')) return

      const currentPath = [...prefix, key]

      if (isDtcgToken(value) && typeof value.$type === 'string') {
        // Build the path: components.button.color.layer-0.background-solid
        const fullPath = ['components', componentKey, ...currentPath].join('.')
        const cssVar = toCssVarName(fullPath, mode)
        const type = value.$type
        const rawValue = value.$value

        // Handle dimension type: extract value and unit
        let extractedValue: JsonValue | undefined = rawValue
        if (type === 'dimension' && isJsonObject(rawValue) && 'value' in rawValue) {
          // For dimension type, extract the value (which may be a number or token reference)
          extractedValue = rawValue.value
        }

        vars.push({
          path: currentPath.join('.'),
          cssVar,
          value: extractedValue,
          type: type,
        })
      } else {
        traverse(value, currentPath)
      }
    })
  }

  traverse(component, [])
  return vars
}
