/**
 * UIKit CSS Variable Resolver
 *
 * Generates CSS variables from recursica_ui-kit.json structure.
 * Handles token references and applies them to the document root.
 */

import type { JsonLike } from './tokens'
import { buildTokenIndex } from './tokens'
import {
  resolveTokenReferenceToCssVar,
  type TokenReferenceContext,
} from '../utils/tokenReferenceParser'
import { typographySubVars } from '../css/typographySubVars'

/**
 * Converts a recursica_ui-kit.json path to a CSS variable name
 *
 * @example
 * toCssVarName('components.button.color.layer-0.background-solid')
 * => '--recursica_ui-kit_components_button_color_layer-0_background_solid'
 *
 * @example
 * toCssVarName('globals.icon.style', 'light')
 * => '--recursica_ui-kit_modes_light_globals_icon_style'
 *
 * @example
 * toCssVarName('globals.icon.style')
 * => '--recursica_ui-kit_globals_icon_style'
 */
function toCssVarName(path: string, mode?: 'light' | 'dark'): string {
  const parts = path
    .replace(/^\.+|\.+$/g, '') // Remove leading/trailing dots
    .split('.')
    .filter(Boolean) // Remove empty parts
    .map((part) => part.replace(/\s+/g, '-').toLowerCase())

  // Remove "ui-kit" from parts if it appears (to avoid double prefix)
  const filteredParts = parts.filter((part) => part !== 'ui-kit')

  // Escape underscores in segment names and join with _
  const escaped = filteredParts.map((seg) => seg.replace(/_/g, '__'))

  // Include mode in the name if provided (like palette vars: --recursica_brand_modes_light_...)
  if (mode) {
    return `--recursica_ui-kit_modes_${mode}_${escaped.join('_')}`
  }

  return `--recursica_ui-kit_${escaped.join('_')}`
}

/**
 * Resolves a token reference to a CSS variable reference
 *
 * Handles references like:
 * - {theme.light.layer.layer-0.property.surface}
 * - {theme.light.palette.neutral.900.tone}
 * - {theme.light.dimension.border-radius.default}
 * - {ui-kit.0.globals.form.indicators.colors.required-asterisk}
 */
function resolveTokenRef(
  value: any,
  _tokenIndex: ReturnType<typeof buildTokenIndex>,
  _theme: JsonLike,
  _uikit: JsonLike,
  depth = 0,
  vars?: Record<string, string>, // Optional vars map to check if UIKit self-references exist
  mode: 'light' | 'dark' = 'light', // Current theme mode for resolving brand references
): string | null {
  if (depth > 10) return null

  // Use centralized token reference parser
  const context: TokenReferenceContext = {
    currentMode: mode,
    tokenIndex: _tokenIndex,
    theme: _theme,
    uikit: _uikit,
  }

  const cssVar = resolveTokenReferenceToCssVar(value, context)
  if (cssVar) {
    // For UIKit self-references, check if the variable exists in vars map
    // If it doesn't exist yet, return null to defer resolution
    if (vars && cssVar.startsWith('var(--recursica_ui-kit_')) {
      const varName = cssVar.replace(/^var\(|\)$/g, '')
      if (!Object.hasOwn(vars, varName)) {
        // Variable doesn't exist yet - return null to defer resolution
        // The second pass will handle this
        return null
      }
    }
    return cssVar
  }

  return null
}

/**
 * Traverses recursica_ui-kit.json and generates CSS variables
 */
function traverseUIKit(
  obj: any,
  prefix: string[],
  vars: Record<string, string>,
  tokenIndex: ReturnType<typeof buildTokenIndex>,
  theme: JsonLike,
  uikit: JsonLike,
  mode: 'light' | 'dark' = 'light',
): void {
  if (obj == null || typeof obj !== 'object') return

  // Skip metadata properties
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      traverseUIKit(item, [...prefix, String(index)], vars, tokenIndex, theme, uikit, mode)
    })
    return
  }

  Object.entries(obj).forEach(([key, value]) => {
    // Skip metadata keys
    if (key.startsWith('$')) return

    // NEW STRUCTURE: Keep "sizes" as-is (don't convert to "size")
    // The new structure uses "variants.sizes" which should remain as "sizes" in CSS var names
    // Only convert "sizes" to "size" for legacy structures (not under variants)
    const isNewStructure = prefix.includes('variants')
    const cssVarKey = key === 'sizes' && !isNewStructure ? 'size' : key
    const currentPath = [...prefix, cssVarKey]

    // If this is a value object with $value (and optionally $type or $extensions.recursica.type)
    if (value && typeof value === 'object' && '$value' in value) {
      const val = (value as any).$value
      // Prefer $type; fall back to $extensions['recursica.type'] for tokens whose type is
      // expressed via extensions (e.g. elevation tokens post-DTCG refactor)
      const dtcgType: string | undefined =
        typeof (value as any).$type === 'string' ? (value as any).$type : undefined
      const extType: string | undefined = !dtcgType
        ? (((value as any).$extensions as Record<string, unknown> | undefined)?.[
            'recursica.type'
          ] as string | undefined)
        : undefined
      const type: string | undefined = dtcgType ?? extType

      const cssVarName = toCssVarName(currentPath.join('.'), mode)

      // Handle dimension type: { value: number | string, unit: string } OR string token reference
      if (type === 'dimension') {
        // Handle null values for dimensions directly (when $value is null)
        if (val === null || val === undefined) {
          vars[cssVarName] = '0px'
          return
        }

        // Check if it's an object with value and unit properties
        if (val && typeof val === 'object' && 'value' in val && 'unit' in val) {
          const dimValue = val.value
          const unit = val.unit || 'px'

          // Handle null values for dimensions - set to 0px
          if (dimValue === null || dimValue === undefined) {
            vars[cssVarName] = '0px'
            return
          }

          // Try to resolve token references in the value
          const resolved = resolveTokenRef(dimValue, tokenIndex, theme, uikit, 0, vars, mode)

          if (resolved) {
            // If resolved to a CSS var, use it directly (it should already have units)
            vars[cssVarName] = resolved
          } else if (dimValue != null) {
            // Check if dimValue is a brace reference that couldn't be resolved yet
            if (
              typeof dimValue === 'string' &&
              dimValue.trim().startsWith('{') &&
              dimValue.trim().endsWith('}')
            ) {
              // Preserve the brace reference for second pass resolution
              vars[cssVarName] = dimValue.trim()
            } else {
              // Use the value with the unit
              if (typeof dimValue === 'number') {
                vars[cssVarName] = `${dimValue}${unit}`
              } else if (typeof dimValue === 'string') {
                const trimmed = dimValue.trim()
                // Check if string already has a unit
                if (
                  /^-?\d+(\.\d+)?(px|em|rem|%|vh|vw|pt|pc|in|cm|mm|ex|ch|vmin|vmax|deg|rad|grad|ms|s|Hz|kHz|dpi|dpcm|dppx)$/i.test(
                    trimmed,
                  )
                ) {
                  vars[cssVarName] = trimmed
                } else if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
                  vars[cssVarName] = `${trimmed}${unit}`
                } else {
                  vars[cssVarName] = trimmed
                }
              } else {
                vars[cssVarName] = String(dimValue)
              }
            }
          }
        } else if (typeof val === 'string') {
          // Dimension type with string token reference (e.g., {brand.typography.caption.letter-spacing})
          const trimmed = val.trim()
          if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            // Try to resolve as a token reference
            const resolved = resolveTokenRef(val, tokenIndex, theme, uikit, 0, vars, mode)
            if (resolved) {
              vars[cssVarName] = resolved
            } else {
              // Preserve the brace reference for second pass resolution
              vars[cssVarName] = trimmed
            }
          }
        }
      } else if (type === 'typography' && typeof val === 'string') {
        // Handle typography type: resolve typography reference to CSS var
        // e.g., {brand.typography.body.font-size} -> var(--recursica_brand_typography_body-font-size)
        const trimmed = val.trim()
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
          // Try to resolve as a token reference (will resolve to typography CSS var)
          const resolved = resolveTokenRef(val, tokenIndex, theme, uikit, 0, vars, mode)
          if (resolved) {
            vars[cssVarName] = resolved
          } else {
            // If not resolved, preserve the reference for second pass
            vars[cssVarName] = val.trim()
          }
        } else {
          // Not a brace reference, use as-is
          vars[cssVarName] = trimmed
        }
        // Per-property companions (`<name>_fontFamily`, …) that the adapter and export read.
        Object.assign(vars, typographySubVars(cssVarName, vars[cssVarName]) ?? {})
      } else if (type === 'variant' && typeof val === 'string') {
        // Handle variant type: extract the variant name from the reference path
        // e.g., {ui-kit.components.button.variants.styles.solid} -> "solid"
        // e.g., {ui-kit.components.button.variants.sizes.small} -> "small"
        const trimmed = val.trim()
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
          const inner = trimmed.slice(1, -1).trim()
          const lastSegment = inner.split('.').pop() || inner
          vars[cssVarName] = lastSegment
        } else {
          vars[cssVarName] = trimmed
        }
      } else if (type === 'elevation') {
        // Handle elevation type: extract elevation name from reference
        // e.g., {brand.elevations.elevation-0} -> elevation-0
        // e.g., {brand.modes.light.elevations.elevation-0} -> elevation-0

        // Handle null values for elevations — means no elevation
        if (val === null || val === undefined) {
          vars[cssVarName] = 'none'
          return
        }

        if (typeof val === 'string') {
          const trimmed = val.trim()
          if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            const inner = trimmed.slice(1, -1).trim()
            // Normalize spaces to dots
            const normalized = inner
              .replace(/\s*\.\s*/g, '.')
              .replace(/\s+/g, '.')
              .replace(/\.+/g, '.')
              .replace(/^\.|\.$/g, '')

            // Extract elevation name from both themed and non-themed patterns:
            // brand.elevations.elevation-0
            // brand.modes.light.elevations.elevation-0
            const elevationMatch = /elevations?\.(elevation-\d+)$/i.exec(normalized)
            if (elevationMatch) {
              vars[cssVarName] = elevationMatch[1] // Just the elevation name like "elevation-0"
            } else {
              // Try to resolve as a regular token reference
              const resolved = resolveTokenRef(val, tokenIndex, theme, uikit, 0, vars, mode)
              if (resolved) {
                vars[cssVarName] = resolved
              } else {
                vars[cssVarName] = val.trim()
              }
            }
          } else {
            // Not a brace reference, use as-is (e.g. already "elevation-0" or "none")
            vars[cssVarName] = trimmed
          }
        } else {
          // Non-string, non-null value — convert to string
          vars[cssVarName] = String(val)
        }
      } else {
        // Handle other types (number, string, color, etc.)

        // For color type, null values should be interpreted as transparent
        // This explicitly sets the color to transparent to override any default library component colors
        if (type === 'color' && (val === null || val === undefined)) {
          vars[cssVarName] = 'transparent'
          return
        }

        // For dimension type, null values should be interpreted as 0px
        // This ensures CSS variables are always generated, allowing components to use "none" option
        if (type === 'dimension' && (val === null || val === undefined)) {
          vars[cssVarName] = '0px'
          return
        }

        // For number type, null values should be interpreted as 0
        if (type === 'number' && (val === null || val === undefined)) {
          vars[cssVarName] = '0'
          return
        }

        // Try to resolve token references
        // Pass vars map so UIKit self-references can check if the referenced var exists
        const resolved = resolveTokenRef(val, tokenIndex, theme, uikit, 0, vars, mode)

        if (resolved) {
          // Always create the CSS variable, even if it references a component-level property
          // Components may reference variant-level CSS variables, so we need to create them
          // The resolved value will point to the component-level variable via var()
          vars[cssVarName] = resolved
        } else if (val != null) {
          // Check if val is a brace reference that couldn't be resolved yet
          // (e.g., UIKit self-reference that doesn't exist yet)
          if (typeof val === 'string' && val.trim().startsWith('{') && val.trim().endsWith('}')) {
            // Preserve the brace reference for second pass resolution
            // Always create the CSS variable - components may reference variant-level variables
            vars[cssVarName] = val.trim()
          } else {
            // Use raw value if it's not a reference
            // For numbers, add px if no unit (unless it's already a string with unit)
            if (type === 'number') {
              if (typeof val === 'number') {
                // Unitless number properties (opacity, scale, etc.) should NOT get px suffix
                // Heuristic: values 0-1 (common for opacity) or var names containing 'opacity' are unitless
                const isUnitless =
                  cssVarName.includes('opacity') ||
                  cssVarName.includes('scale') ||
                  cssVarName.includes('line-height')
                vars[cssVarName] = isUnitless ? `${val}` : `${val}px`
              } else if (typeof val === 'string') {
                // Check if string already has a unit
                const trimmed = val.trim()
                if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
                  const isUnitless =
                    cssVarName.includes('opacity') ||
                    cssVarName.includes('scale') ||
                    cssVarName.includes('line-height')
                  vars[cssVarName] = isUnitless ? trimmed : `${trimmed}px`
                } else {
                  vars[cssVarName] = trimmed
                }
              } else {
                vars[cssVarName] = String(val)
              }
            } else if (type === 'string') {
              vars[cssVarName] = String(val)
            } else {
              vars[cssVarName] = String(val)
            }
          }
        }
      }
    } else {
      // Continue traversing
      traverseUIKit(value, currentPath, vars, tokenIndex, theme, uikit, mode)
    }
  })
}

/**
 * Builds CSS variables from recursica_ui-kit.json
 *
 * @param tokens - Tokens JSON for resolving token references
 * @param theme - Theme/Brand JSON for resolving theme references
 * @param uikit - UIKit JSON to process
 * @returns Map of CSS variable names to values
 */
export function buildUIKitVars(
  tokens: JsonLike,
  theme: JsonLike,
  uikit: JsonLike,
  mode: 'light' | 'dark' = 'light',
): Record<string, string> {
  const vars: Record<string, string> = {}
  const tokenIndex = buildTokenIndex(tokens)

  const uikitRoot: any = uikit

  // Handle two possible structures:
  // 1. { "0": { "globals": {...}, "button": {...} }, "3": {...} } - mode-based
  // 2. { "ui-kit": { "globals": {...}, "components": {...} } } - flat structure with components inside ui-kit

  // First pass: Generate all variables (with placeholders for UIKit self-references)
  if (uikitRoot?.['0']) {
    // Structure 1: Mode-based (0 = light, 3 = dark)
    // Process mode "0" (light mode) as the default
    const lightMode = uikitRoot['0']
    traverseUIKit(lightMode, [], vars, tokenIndex, theme, uikit, mode)
  } else if (uikitRoot?.['ui-kit']) {
    // Structure 2: Flat structure with "ui-kit" containing both "globals" and "components"
    // Process "ui-kit" section (skip the "ui-kit" key in path)
    // This will traverse both "globals" and "components" as siblings
    traverseUIKit(uikitRoot['ui-kit'], [], vars, tokenIndex, theme, uikit, mode)
  } else {
    // Fallback: treat entire object as UIKit structure
    traverseUIKit(uikitRoot, [], vars, tokenIndex, theme, uikit, mode)
  }

  // Second pass: Resolve any UIKit self-references that weren't resolved in first pass
  // (This handles cases where a variable references another UIKit variable)
  // Keep iterating until no more changes (handles transitive references)
  let changed = true
  let iterations = 0
  const maxIterations = 10 // Prevent infinite loops

  // Helper to extract component-level property path from UIKit reference
  const extractComponentPropertyPath = (ref: string): string[] | null => {
    const trimmed = ref.trim()
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) return null

    const inner = trimmed.slice(1, -1).trim()
    const parts = inner.split('.').filter(Boolean)

    // Look for pattern: ui-kit.components.{component}.properties.{path}
    const componentsIdx = parts.indexOf('components')
    if (componentsIdx === -1 || componentsIdx + 2 >= parts.length) return null

    const componentName = parts[componentsIdx + 1]
    const propertiesIdx = parts.indexOf('properties', componentsIdx + 2)
    if (propertiesIdx === -1) return null

    return [componentName, ...parts.slice(propertiesIdx + 1)]
  }

  // Helper to look up component-level property in recursica_ui-kit.json
  const lookupComponentProperty = (path: string[]): any => {
    if (path.length === 0) return null

    const uikitRoot: any = uikit
    const components = uikitRoot?.['ui-kit']?.components || uikitRoot?.['0']?.components || {}
    const componentName = path[0]
    const component = components[componentName]
    if (!component) return null

    // Navigate to properties.{rest of path}
    let current: any = component.properties
    for (let i = 1; i < path.length; i++) {
      if (!current || typeof current !== 'object') return null
      current = current[path[i]]
    }

    return current
  }

  while (changed && iterations < maxIterations) {
    changed = false
    iterations++

    for (const [key, value] of Object.entries(vars)) {
      if (typeof value === 'string') {
        // Check for unresolved references (still in brace format)
        // This includes UIKit self-references and brand/theme references that weren't resolved
        const trimmed = value.trim()
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
          const resolved = resolveTokenRef(value, tokenIndex, theme, uikit, 0, vars, mode)
          // Update if we got a resolution and it's different from the original
          // (resolved will be a CSS var reference like "var(--recursica_...)" or null)
          if (resolved && typeof resolved === 'string' && !resolved.startsWith('{')) {
            vars[key] = resolved
            changed = true
          } else if (!resolved) {
            // Check if this is a UIKit self-reference to a component-level property
            // that doesn't exist yet - try to generate it from recursica_ui-kit.json
            const componentPropPath = extractComponentPropertyPath(trimmed)
            if (componentPropPath) {
              const propValue = lookupComponentProperty(componentPropPath)
              if (
                propValue &&
                typeof propValue === 'object' &&
                '$value' in propValue &&
                '$type' in propValue
              ) {
                // Found the component-level property in recursica_ui-kit.json - generate its CSS variable
                const componentName = componentPropPath[0]
                const propPath = componentPropPath.slice(1)
                const componentPropCssVarName = toCssVarName(
                  `components.${componentName}.properties.${propPath.join('.')}`,
                  mode,
                )

                // Only generate if it doesn't already exist
                if (!vars[componentPropCssVarName]) {
                  // Resolve the property value recursively
                  const propResolved = resolveTokenRef(
                    propValue.$value,
                    tokenIndex,
                    theme,
                    uikit,
                    0,
                    vars,
                    mode,
                  )
                  if (
                    propResolved &&
                    typeof propResolved === 'string' &&
                    !propResolved.startsWith('{')
                  ) {
                    vars[componentPropCssVarName] = propResolved
                    changed = true

                    // Now try to resolve the original reference again
                    const retryResolved = resolveTokenRef(
                      value,
                      tokenIndex,
                      theme,
                      uikit,
                      0,
                      vars,
                      mode,
                    )
                    if (
                      retryResolved &&
                      typeof retryResolved === 'string' &&
                      !retryResolved.startsWith('{')
                    ) {
                      vars[key] = retryResolved
                      changed = true
                    }
                  }
                }
              }
              // Component-level property doesn't exist in recursica_ui-kit.json - skip it
              // Unresolved references will be caught by the CSS var audit
            }

            // Unresolved references will be caught by the CSS var audit
            // Silently skip - these are expected for some references that may not be resolvable
          }
        }

        // Check for var() references to UIKit vars that might not exist
        // (This is just for validation - broken references will be caught by the audit)
        const varMatches = value.match(/var\s*\(\s*(--recursica_ui-kit_[^)]+)\s*\)/g)
        if (varMatches) {
          // If the referenced variable doesn't exist in vars, it's broken
          // But we can't fix it here - it means the variable wasn't generated
          // This will be caught by the audit
        }
      }
    }
  }

  return vars
}
