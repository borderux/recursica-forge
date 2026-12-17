/**
 * Utility to update Brand JSON in the store when CSS variables are changed.
 * Mirrors the updateUIKitValue pattern for brand variables.
 *
 * `cssVarToRef()` already contains battle-tested de-flattening rules that convert
 * CSS var flat segments back to nested JSON paths (e.g. `elements_text-alert` →
 * `elements.text.alert`). However, it also strips `modes.{mode}.` for component
 * theme-agnosticism. We use its output but restore the mode segment before
 * converting the ref to a navigation path array.
 */

import { getVarsStore } from '../store/varsStore'
import { cssVarToRef } from './cssVarBuilder'
import { isDtcgToken, isJsonObject, type JsonObject, type JsonValue } from '../types/json'

/**
 * Extracts the mode (`light` or `dark`) directly from a brand CSS var name.
 * Returns null for brand vars that don't include a mode segment.
 */
function extractModeFromCssVar(cssVar: string): 'light' | 'dark' | null {
  const m = cssVar.match(/--recursica_brand_modes_(light|dark)_/)
  return m ? (m[1] as 'light' | 'dark') : null
}

/**
 * Converts a `--recursica_brand_*` CSS variable name to the JSON navigation path.
 *
 * Strategy:
 *   1. Let `cssVarToRef` handle all the complex de-flattening (elements.text.alert,
 *      core-colors nesting, etc.) — it already has every rule encoded.
 *   2. Extract the mode from the raw CSS var name (before cssVarToRef strips it).
 *   3. Reconstruct the full mode-aware path: `brand.modes.{mode}.<rest>`.
 */
function cssVarToJsonPath(cssVar: string): string[] | null {
  if (!cssVar.startsWith('--recursica_brand_')) return null

  const ref = cssVarToRef(cssVar)
  if (!ref || !ref.startsWith('{brand.') || !ref.endsWith('}')) return null

  // ref is already mode-stripped, e.g. "{brand.palettes.core-colors.alert.on-tone}"
  const inner = ref.slice(1, -1) // "brand.palettes.core-colors.alert.on-tone"
  const afterBrand = inner.slice('brand.'.length) // "palettes.core-colors.alert.on-tone"

  const mode = extractModeFromCssVar(cssVar)
  if (!mode) {
    // No mode in CSS var — navigate directly from brand root
    return inner.split('.')
  }

  // Reconstruct the full path with mode: brand.modes.{mode}.<rest>
  return `brand.modes.${mode}.${afterBrand}`.split('.')
}

export function updateBrandValue(cssVar: string, value: string): boolean {
  const store = getVarsStore()

  const path = cssVarToJsonPath(cssVar)
  if (!path) return false

  const themeCopy = store.getLatestThemeCopy()
  if (!isJsonObject(themeCopy)) return false

  // Resolve the incoming value to a DTCG JSON reference string.
  let jsonValue = value
  const resolvedRef = cssVarToRef(value)

  if (resolvedRef) {
    jsonValue = resolvedRef
    // cssVarToRef strips `modes.{mode}.` from brand refs. Re-inject it so the stored
    // $value correctly points to the mode-specific path in the JSON (unless it is a global reference like dimensions or typography).
    if (
      path.length > 2 &&
      path[0] === 'brand' &&
      path[1] === 'modes' &&
      (path[2] === 'light' || path[2] === 'dark')
    ) {
      const mode = path[2]
      if (
        jsonValue.startsWith('{brand.') &&
        !jsonValue.startsWith('{brand.modes.') &&
        !jsonValue.startsWith('{brand.dimensions.') &&
        !jsonValue.startsWith('{brand.typography.')
      ) {
        jsonValue = jsonValue.replace('{brand.', `{brand.modes.${mode}.`)
      }
    }
  } else if (/^elevation-\d+$/.test(value.trim())) {
    // Elevation CSS vars legitimately carry a bare elevation name rather than a var() reference
    // (validateCssVarValue allows that form, and the Layers panel reads both back). The JSON,
    // though, must hold a DTCG reference — storing the bare name leaves `$value: "elevation-2"`,
    // which points at nothing and is not a resolvable reference.
    //
    // This was previously masked: the Layers panel writes the JSON a second time via its own
    // onUpdate handler, with the correct `{brand.modes.<mode>.elevations.<name>}`, and that
    // happened to land after this one. Any caller without that second write — or a change in
    // ordering — would persist the malformed value.
    const mode =
      path[0] === 'brand' && path[1] === 'modes' && (path[2] === 'light' || path[2] === 'dark')
        ? path[2]
        : null
    if (!mode) return false
    jsonValue = `{brand.modes.${mode}.elevations.${value.trim()}}`
  } else if (value.includes('var(')) {
    // A var() reference that cssVarToRef couldn't convert — cannot persist safely.
    return false
  }

  // Navigate the theme JSON to the parent of the target key.
  let current: JsonObject = themeCopy
  for (let i = 0; i < path.length - 1; i++) {
    const segment = path[i]
    const child = current[segment]
    if (isJsonObject(child)) {
      current = child
      continue
    }
    if (segment === 'interactive' || segment === 'default' || segment === 'hover') {
      const created: JsonObject = {}
      current[segment] = created
      if (segment === 'default') {
        // Clean flat structure properties to avoid pollution
        delete current.tone
        delete current['on-tone']
      }
      current = created
    } else {
      // Path segment missing: the JSON structure doesn't match what the CSS var implies.
      // Abort rather than auto-creating nodes in the wrong location.
      return false
    }
  }

  const finalKey = path[path.length - 1]

  // If current is a composite token (e.g., typography or shadow), its sub-properties are stored inside its $value object.
  const compositeValue =
    current.$type === 'typography' || current.$type === 'shadow' ? current.$value : undefined

  if (isJsonObject(compositeValue)) {
    if (!writeTokenValue(compositeValue[finalKey], jsonValue)) {
      compositeValue[finalKey] = jsonValue
    }
  } else if (!writeTokenValue(current[finalKey], jsonValue)) {
    current[finalKey] = { $type: 'color', $value: jsonValue }
  }

  store.setThemeSilent(themeCopy)
  return true
}

/**
 * Writes `jsonValue` into the `$value` of `token` when it is a token. A dimension token
 * (`$value: { value, unit }`) keeps that shape when the incoming value is a plain length.
 * Returns false when `token` is not a token, leaving the caller to create one.
 */
function writeTokenValue(token: JsonValue | undefined, jsonValue: string): boolean {
  if (!isDtcgToken(token)) return false
  const hasUnitObject = isJsonObject(token.$value) && 'unit' in token.$value
  const match = hasUnitObject ? jsonValue.trim().match(/^(-?\d+(?:\.\d+)?)(px|rem|em|%)?$/) : null
  token.$value = match ? { value: parseFloat(match[1]), unit: match[2] || 'px' } : jsonValue
  return true
}
