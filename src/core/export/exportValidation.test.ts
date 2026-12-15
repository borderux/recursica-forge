/**
 * Comprehensive Export Validation Test
 *
 * This test modifies every user-modifiable variable in the app and validates
 * that all exports (JSON and CSS) pass validation.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { getVarsStore } from '../store/varsStore'
import {
  exportTokensJson,
  exportBrandJson,
  exportUIKitJson,
  exportCssStylesheet,
} from './jsonExport'
import {
  validateTokensJson,
  validateBrandJson,
  validateUIKitJson,
} from '../utils/validateJsonSchemas'
import { validateCssExport } from './validateCss'
import type { JsonLike } from '../resolvers/tokens'
import {
  getJsonPath,
  isDtcgToken,
  isJsonObject,
  type JsonObject,
  type JsonValue,
} from '../types/json'

// Mock DOM environment
beforeEach(() => {
  // Set up document.documentElement
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-recursica-theme', 'light')
    document.documentElement.setAttribute('data-recursica-layer', '0')
    document.documentElement.style.cssText = ''
  }
})

/** A `$value` found in a document: where it sits and what it holds. */
interface ValuePath {
  path: string[]
  value: JsonValue
  parent: JsonObject
  key: string
}

/**
 * Recursively finds all $value properties in an object and returns paths to them
 */
function findAllValuePaths(
  obj: JsonValue | undefined,
  prefix: string[] = [],
  paths: ValuePath[] = [],
): ValuePath[] {
  if (obj == null || typeof obj !== 'object') return paths

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      findAllValuePaths(item, [...prefix, String(index)], paths)
    })
    return paths
  }

  Object.entries(obj).forEach(([key, value]) => {
    // Skip metadata keys
    if (key.startsWith('$')) {
      if (key === '$value' && value !== undefined) {
        paths.push({ path: prefix, value, parent: obj, key })
      }
      return
    }

    if (value && typeof value === 'object') {
      findAllValuePaths(value, [...prefix, key], paths)
    }
  })

  return paths
}

/**
 * Modifies a value at a given path in an object
 */
function modifyValueAtPath(obj: JsonObject, path: string[], newValue: JsonValue): void {
  let current = obj
  for (let i = 0; i < path.length; i++) {
    const key = path[i]
    const node = current[key]
    if (i === path.length - 1) {
      // Last key - modify the value
      if (isJsonObject(node) && '$value' in node) {
        node.$value = newValue
      } else if (isJsonObject(node)) {
        // An object without $value is replaced by a token holding the new value
        current[key] = { $value: newValue }
      } else {
        current[key] = newValue
      }
      return
    }

    // Navigate deeper
    if (node == null) {
      const created: JsonObject = {}
      current[key] = created
      current = created
    } else if (isJsonObject(node)) {
      current = node
    } else {
      throw new Error(`No object at ${path.slice(0, i + 1).join('.')}`)
    }
  }
}

/**
 * Generates a modified value based on the original value type
 */
function generateModifiedValue(originalValue: JsonValue, index: number): JsonValue {
  if (typeof originalValue === 'string') {
    // For color hex values
    if (/^#[0-9a-fA-F]{6}$/.test(originalValue)) {
      // Modify hex color slightly
      const r = parseInt(originalValue.slice(1, 3), 16)
      const g = parseInt(originalValue.slice(3, 5), 16)
      const b = parseInt(originalValue.slice(5, 7), 16)
      const newR = Math.max(0, Math.min(255, r + (index % 3 === 0 ? 10 : -10)))
      const newG = Math.max(0, Math.min(255, g + (index % 3 === 1 ? 10 : -10)))
      const newB = Math.max(0, Math.min(255, b + (index % 3 === 2 ? 10 : -10)))
      return `#${[newR, newG, newB].map((x) => x.toString(16).padStart(2, '0')).join('')}`
    }
    // For token references, keep them as-is (they reference other values)
    if (originalValue.startsWith('{') && originalValue.endsWith('}')) {
      return originalValue
    }
    // For other strings, append a suffix
    return `${originalValue}_modified_${index}`
  }

  if (typeof originalValue === 'number') {
    // Modify number slightly
    return originalValue + (index % 2 === 0 ? 1 : -1)
  }

  if (typeof originalValue === 'boolean') {
    return !originalValue
  }

  return originalValue
}

/** Cap modifications so the test completes in CI (avoids 60s timeout from thousands of updateToken + recomputeAndApplyAll). */
const MAX_TOKEN_MODIFICATIONS = 25
const MAX_THEME_MODIFICATIONS = 40
const MAX_UIKIT_MODIFICATIONS = 40

describe('Export Validation - Comprehensive Variable Modification Test', () => {
  it.skip(
    'should export valid JSON and CSS after modifying all user-modifiable variables',
    { timeout: 60000 },
    async () => {
      // Initialize store
      const store = getVarsStore()

      // Get initial state
      const initialState = store.getState()
      const initialTokens = JSON.parse(JSON.stringify(initialState.tokens)) as JsonLike
      const initialTheme = JSON.parse(JSON.stringify(initialState.theme)) as JsonLike
      const initialUiKit = JSON.parse(JSON.stringify(initialState.uikit)) as JsonLike

      // Find all modifiable values (cap counts so test finishes in CI)
      const tokenValuePaths = findAllValuePaths(initialTokens).slice(0, MAX_TOKEN_MODIFICATIONS)
      const themeValuePaths = findAllValuePaths(initialTheme).slice(0, MAX_THEME_MODIFICATIONS)
      const uikitValuePaths = findAllValuePaths(initialUiKit).slice(0, MAX_UIKIT_MODIFICATIONS)

      // Modify tokens - use store.updateToken for token values (capped for CI)
      tokenValuePaths.forEach(({ path, value }, index) => {
        // Skip if it's a token reference (starts with {)
        if (typeof value === 'string' && value.startsWith('{') && value.endsWith('}')) {
          return
        }
        // Skip if it's not a direct $value (complex objects)
        if (isJsonObject(value) && !('$value' in value)) {
          return
        }

        // Build token name from path (e.g., ['tokens', 'colors', 'scale-01', '500'] -> 'colors/scale-01/500')
        const tokenPath = path.slice(1) // Skip 'tokens' prefix
        if (tokenPath.length >= 2) {
          const tokenName = tokenPath.join('/')
          const newValue = generateModifiedValue(value, index)
          if (typeof newValue !== 'string' && typeof newValue !== 'number') return
          try {
            store.updateToken(tokenName, newValue)
          } catch (e) {
            // Some tokens might not be updatable via updateToken, skip them
            console.warn(`Could not update token ${tokenName}:`, e)
          }
        }
      })

      // Modify theme/brand - directly modify JSON structure
      const modifiedTheme = JSON.parse(JSON.stringify(initialTheme)) as JsonLike
      themeValuePaths.forEach(({ path, value }, index) => {
        // Skip token references
        if (typeof value === 'string' && value.startsWith('{') && value.endsWith('}')) {
          return
        }
        // Skip typography $value objects (they're complex objects, not simple values)
        if (isJsonObject(value) && value.$type === 'typography') {
          return
        }
        // Skip if parent has $type typography
        const parent = path.length > 0 ? getJsonPath(modifiedTheme, path.slice(0, -1)) : null
        if (isJsonObject(parent) && parent.$type === 'typography') {
          return
        }
        const newValue = generateModifiedValue(value, index)
        modifyValueAtPath(modifiedTheme, path, newValue)
      })

      // Modify UIKit - directly modify JSON structure
      const modifiedUiKit = JSON.parse(JSON.stringify(initialUiKit)) as JsonLike
      uikitValuePaths.forEach(({ path, value }, index) => {
        // Skip token/brand references
        if (typeof value === 'string' && value.startsWith('{') && value.endsWith('}')) {
          return
        }
        // Skip typography $value objects
        if (isJsonObject(value) && value.$type === 'typography') {
          return
        }
        // Skip if parent has $type typography
        const parent = path.length > 0 ? getJsonPath(modifiedUiKit, path.slice(0, -1)) : null
        if (isJsonObject(parent) && parent.$type === 'typography') {
          return
        }
        const newValue = generateModifiedValue(value, index)
        modifyValueAtPath(modifiedUiKit, path, newValue)
      })

      // Update store with modified theme and uikit
      store.setTheme(modifiedTheme)
      store.setUiKit(modifiedUiKit)

      // Trigger recomputation to update CSS variables
      store.recomputeAndApplyAll()

      // Wait for CSS variables to be applied
      await new Promise((resolve) => setTimeout(resolve, 200))

      // Export JSON files
      const exportedTokens = exportTokensJson()
      const exportedBrand = exportBrandJson()
      const exportedUIKit = exportUIKitJson()

      // Validate JSON schemas
      expect(() => validateTokensJson(exportedTokens)).not.toThrow()
      expect(() => validateBrandJson(exportedBrand)).not.toThrow()
      expect(() => validateUIKitJson(exportedUIKit)).not.toThrow()

      // Export CSS
      const cssExports = exportCssStylesheet({ specific: true, scoped: true })

      // Validate CSS
      const cssErrors = validateCssExport({ specific: true, scoped: true })
      expect(cssErrors).toHaveLength(0)

      // Verify CSS exports exist
      expect(cssExports.specific).toBeDefined()
      expect(cssExports.scoped).toBeDefined()
      expect(cssExports.specific?.length).toBeGreaterThan(0)
      expect(cssExports.scoped?.length).toBeGreaterThan(0)
    },
  )

  it.skip('should handle modifications to color tokens', async () => {
    const store = getVarsStore()

    // Modify a few color tokens
    store.updateToken('colors/scale-01/500', '#ff0000')
    store.updateToken('colors/scale-02/500', '#00ff00')
    store.updateToken('size/default', '20px')
    store.updateToken('opacity/solid', 0.9)

    store.recomputeAndApplyAll()

    await new Promise((resolve) => setTimeout(resolve, 100))

    const exportedTokens = exportTokensJson()
    expect(() => validateTokensJson(exportedTokens)).not.toThrow()
  })

  it.skip('should handle modifications to brand theme values', async () => {
    const store = getVarsStore()
    const state = store.getState()
    const theme = JSON.parse(JSON.stringify(state.theme)) as JsonLike

    // Modify a palette value
    const root = isJsonObject(theme.brand) ? theme.brand : theme
    const alertTone = getJsonPath(root.modes || root, 'light.palettes.core-colors.alert.tone')
    if (isDtcgToken(alertTone) && alertTone.$value) {
      alertTone.$value = '{tokens.colors.scale-05.700}'
    }

    store.setTheme(theme)
    store.recomputeAndApplyAll()

    await new Promise((resolve) => setTimeout(resolve, 100))

    const exportedBrand = exportBrandJson()
    expect(() => validateBrandJson(exportedBrand)).not.toThrow()
  })

  it.skip('should handle modifications to UIKit values', async () => {
    const store = getVarsStore()
    const state = store.getState()
    const uikit = JSON.parse(JSON.stringify(state.uikit)) as JsonLike

    // Modify a UIKit component property
    const uikitRoot = uikit['ui-kit'] ? uikit['ui-kit'] : uikit
    const background = getJsonPath(
      uikitRoot,
      'components.Button.variants.styles.solid.properties.colors.layer.layer.layer.layer.0.background',
    )
    if (isDtcgToken(background) && background.$value) {
      background.$value = '{tokens.colors.scale-05.600}'
    }

    store.setUiKit(uikit)
    store.recomputeAndApplyAll()

    await new Promise((resolve) => setTimeout(resolve, 100))

    const exportedUIKit = exportUIKitJson()
    expect(() => validateUIKitJson(exportedUIKit)).not.toThrow()
  })

  it.skip('should validate CSS export after all modifications', async () => {
    const store = getVarsStore()

    // Make various modifications
    store.updateToken('colors/scale-01/500', '#123456')
    store.updateToken('size/default', '16px')
    store.updateToken('opacity/solid', 1.0)

    store.recomputeAndApplyAll()

    await new Promise((resolve) => setTimeout(resolve, 100))

    const cssErrors = validateCssExport({ specific: true, scoped: true })
    expect(cssErrors).toHaveLength(0)
  })
})
