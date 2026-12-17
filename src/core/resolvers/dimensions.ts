/**
 * Dimension CSS Variable Resolver
 *
 * Generates CSS variables from recursica_brand.json dimension section.
 */

import type { JsonLike, TokenIndex } from './tokens'
import { buildTokenIndex } from './tokens'
import { isJsonObject, isJsonPrimitive } from '../types/json'
import type { JsonValue } from '../types/json'
import {
  resolveTokenReferenceToCssVar,
  type TokenReferenceContext,
} from '../utils/tokenReferenceParser'

/**
 * Recursively traverses dimension object and generates CSS variables
 */
function traverseDimensions(
  obj: JsonValue | undefined,
  prefix: string[],
  vars: Record<string, string>,
  tokenIndex: TokenIndex,
  theme: JsonLike,
  mode: 'light' | 'dark',
): void {
  if (obj == null || typeof obj !== 'object') return

  Object.entries(obj).forEach(([key, value]) => {
    // Skip metadata keys
    if (key.startsWith('$')) return

    const currentPath = [...prefix, key]

    // If this is a value object with $type and $value
    if (isJsonObject(value) && '$value' in value && '$type' in value) {
      const val = value.$value
      const type = value.$type
      // Dimensions are now at brand level, so CSS vars don't include mode
      const cssVarName = `--recursica_brand_dimensions_${currentPath.join('_')}`

      // Check if value is a token reference (e.g., {tokens.sizes.2x})
      if (typeof val === 'string') {
        const context: TokenReferenceContext = {
          tokenIndex,
        }
        const cssVar = resolveTokenReferenceToCssVar(val, context)
        if (cssVar) {
          vars[cssVarName] = cssVar
          return // Skip to next iteration
        }
      }

      // If not a reference, resolve it (but this shouldn't happen for brand vars)
      // This is a fallback for raw values
      if (type === 'number') {
        if (typeof val === 'number') {
          vars[cssVarName] = `${val}px`
        } else if (typeof val === 'string') {
          const trimmed = val.trim()
          if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
            vars[cssVarName] = `${trimmed}px`
          } else {
            vars[cssVarName] = trimmed
          }
        } else if (isJsonPrimitive(val)) {
          vars[cssVarName] = String(val)
        }
      } else if (isJsonPrimitive(val)) {
        vars[cssVarName] = String(val)
      }
    } else {
      // Continue traversing
      traverseDimensions(value, currentPath, vars, tokenIndex, theme, mode)
    }
  })
}

/**
 * Builds CSS variables from recursica_brand.json dimension section
 *
 * @param tokens - Tokens JSON for resolving token references
 * @param theme - Brand JSON containing dimension definitions
 * @param mode - 'light' or 'dark'
 * @returns Map of CSS variable names to values
 */
export function buildDimensionVars(
  tokens: JsonLike,
  theme: JsonLike,
  mode: 'light' | 'dark',
): Record<string, string> {
  const vars: Record<string, string> = {}
  const tokenIndex = buildTokenIndex(tokens)

  const troot = theme?.brand ? theme.brand : theme
  // Dimensions are now at brand level, not mode level
  const dimensions = isJsonObject(troot) ? troot.dimensions : undefined

  if (dimensions) {
    // Dimensions are mode-agnostic, but we still need mode for CSS var naming
    // Generate CSS vars without mode prefix since dimensions are shared
    traverseDimensions(dimensions, [], vars, tokenIndex, theme, mode)

    // Dimensions are now using consistent plural forms (general, icons, etc.)
  }

  return vars
}
