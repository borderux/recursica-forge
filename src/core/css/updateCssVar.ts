/**
 * Centralized CSS Variable Update Function
 *
 * All CSS variable updates should go through this function to ensure:
 * - Validation (brand vars must reference tokens)
 * - Consistency (all updates use same path)
 * - Traceability (can log/audit updates)
 * - Future: reactive updates (AA compliance, etc.)
 */

import { isBrandVar, validateCssVarValue } from './varTypes'
import { findTokenByHex, tokenToCssVar } from './tokenRefs'
import { removeUIKitValue, updateUIKitValue } from './updateUIKitValue'
import { getVarsStore } from '../store/varsStore'
import { checkForGlobalRef } from './globalRefInterceptor'
import { checkForOnToneConflict, readCurrentDtcgRef } from './onToneInterceptor'
import { updateBrandValue } from './updateBrandValue'
import { typographySubVars } from './typographySubVars'
import { getJsonPath, isJsonObject, type JsonValue } from '../types/json'

// Global flag to suppress events during bulk updates
let suppressEvents = false
const pendingCssVars: Set<string> = new Set()
let batchTimeout: ReturnType<typeof setTimeout> | null = null

// Debounce map for CSS properties
const cssVarDebounceTimers: Record<string, ReturnType<typeof setTimeout>> = {}
const UPDATE_DEBOUNCE_MS = 300

/**
 * Suppress cssVarsUpdated events during bulk updates
 */
export function suppressCssVarEvents(suppress: boolean) {
  suppressEvents = suppress
  if (!suppress && pendingCssVars.size > 0) {
    // Fire batched event when suppression is lifted
    fireBatchedEvent()
  }
}

/**
 * Clear pending CSS vars without firing events
 */
export function clearPendingCssVars() {
  pendingCssVars.clear()
  if (batchTimeout) {
    clearTimeout(batchTimeout)
    batchTimeout = null
  }
}

/**
 * Fire a batched cssVarsUpdated event with all pending CSS vars
 */
function fireBatchedEvent() {
  if (batchTimeout) {
    clearTimeout(batchTimeout)
  }
  batchTimeout = setTimeout(() => {
    if (pendingCssVars.size > 0 && !suppressEvents) {
      const varsToDispatch = Array.from(pendingCssVars)
      try {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: varsToDispatch },
          }),
        )
      } catch {
        // Ignore errors if window is not available (SSR)
      }
      pendingCssVars.clear()
    }
    batchTimeout = null
  }, 50) // Small delay to batch multiple rapid updates
}

/**
 * Layer geometry is mode-independent, but is stored per theme.
 *
 * `brand.modes.<mode>.layers.layer-N.properties.{padding,border-radius,border-size}` holds the
 * same value in light and dark by design — the shipped brand has them identical on all four
 * layers, and the Layers page offers one control per layer, targeting whichever mode is being
 * viewed (see LayersPage's useThemeMode). So an edit made in light mode wrote light only and left
 * dark on the old value, and the exported brand JSON came out with the two modes disagreeing on a
 * property that cannot legitimately differ.
 *
 * Surface and border-color are excluded because they are colours and genuinely mode-dependent;
 * elevation is excluded because it references mode-specific elevation tokens.
 *
 * Returns the opposite-mode var name to keep in step, or null when the var is not one of these.
 */
const MODE_INDEPENDENT_LAYER_PROPS = new Set(['padding', 'border-radius', 'border-size'])

export function modeIndependentLayerCounterpart(cssVarName: string): string | null {
  const m = /^--recursica_brand_modes_(light|dark)_layers_layer-\d+_properties_(.+)$/.exec(
    cssVarName,
  )
  if (!m) return null
  if (!MODE_INDEPENDENT_LAYER_PROPS.has(m[2])) return null
  return m[1] === 'light'
    ? cssVarName.replace('_modes_light_', '_modes_dark_')
    : cssVarName.replace('_modes_dark_', '_modes_light_')
}

/**
 * Updates a single CSS variable with validation
 *
 * @param cssVarName - The CSS variable name (e.g., '--recursica_brand_light_palettes_core_black')
 * @param value - The value to set (must be a token reference for brand vars)
 * @param tokens - Optional tokens object for auto-fixing hex values
 * @param silent - If true, don't dispatch cssVarsUpdated event (for bulk updates)
 * @returns true if update was successful, false if validation failed
 */
export function updateCssVar(
  cssVarName: string,
  value: string,
  tokens?: JsonValue,
  options?:
    | { silent?: boolean; immediate?: boolean; noGlobalRefCheck?: boolean; noOnToneCheck?: boolean }
    | boolean,
  immediate?: boolean,
  noGlobalRefCheck?: boolean,
): boolean {
  // Support both legacy positional args and new options object
  const opts = options && typeof options === 'object' ? options : {}
  const resolvedSilent = opts.silent ?? (typeof options === 'boolean' ? options : false)
  const resolvedImmediate = opts.immediate ?? immediate ?? false
  const resolvedNoGRC = opts.noGlobalRefCheck ?? noGlobalRefCheck ?? false
  const resolvedNoOTC = opts.noOnToneCheck ?? false
  const root = document.documentElement
  const trimmedValue = value.trim()

  // CRITICAL: UIKit CSS variables should ALWAYS be silent - they're managed via toolbar
  // and don't need to trigger component re-renders (CSS var() references resolve automatically)
  // UIKit vars should never dispatch cssVarsUpdated events - they update the DOM directly
  // and CSS automatically picks up the changes via var() references
  const isUIKitVar =
    cssVarName.includes('_ui-kit_') &&
    (cssVarName.includes('_components_') || cssVarName.includes('_globals_'))
  // UIKit vars are ALWAYS silent, regardless of the silent parameter
  // For non-UIKit vars, respect the silent parameter
  const shouldBeSilent = isUIKitVar || resolvedSilent

  // Validate brand vars must use token references
  if (isBrandVar(cssVarName)) {
    const validation = validateCssVarValue(cssVarName, trimmedValue)
    if (!validation.valid) {
      // Try to auto-fix if it's a hex color
      const fixed = tryFixBrandVarValue(cssVarName, trimmedValue, tokens)
      if (fixed) {
        root.style.setProperty(cssVarName, fixed)
        if (!shouldBeSilent && !suppressEvents) {
          pendingCssVars.add(cssVarName)
          fireBatchedEvent()
        }
        return true
      } else {
        return false
      }
    }
  }

  // Clear any existing debounce timer for this specific CSS variable
  if (cssVarDebounceTimers[cssVarName]) {
    clearTimeout(cssVarDebounceTimers[cssVarName])
  }

  // IMMEDIATELY apply the CSS variable to the DOM to ensure 60fps live previews
  root.style.setProperty(cssVarName, trimmedValue)

  // Keep mode-independent layer geometry in step across light/dark (see the helper above).
  const layerCounterpart = modeIndependentLayerCounterpart(cssVarName)
  if (layerCounterpart) {
    root.style.setProperty(layerCounterpart, trimmedValue)
  }

  // For mode-independent UIKit vars (dimensions, border-radius, padding, etc.), also
  // mirror the change to the opposite-mode themed var immediately.
  // Without this, the preservation loop in recomputeAndApplyAll reads the stale
  // opposite-mode DOM value (from the last recompute) and treats it as a user change,
  // overriding the correct JSON-derived value and reverting the user's edit.
  // Color vars (_properties_colors_) are deliberately excluded — they ARE mode-dependent
  // and must not be cross-copied between light and dark.
  if (isUIKitVar && !cssVarName.includes('_properties_colors_')) {
    if (cssVarName.includes('_modes_light_')) {
      const darkVarName = cssVarName.replace('_modes_light_', '_modes_dark_')
      root.style.setProperty(darkVarName, trimmedValue)
    } else if (cssVarName.includes('_modes_dark_')) {
      const lightVarName = cssVarName.replace('_modes_dark_', '_modes_light_')
      root.style.setProperty(lightVarName, trimmedValue)
    }
  }

  // A typography-style property also has per-property companions (`<name>_fontFamily`, …) that
  // the published adapter reads. Keep them pointing at the newly chosen style, in both modes.
  if (isUIKitVar) {
    const counterpart = cssVarName.includes('_modes_light_')
      ? cssVarName.replace('_modes_light_', '_modes_dark_')
      : cssVarName.includes('_modes_dark_')
        ? cssVarName.replace('_modes_dark_', '_modes_light_')
        : null
    for (const name of counterpart ? [cssVarName, counterpart] : [cssVarName]) {
      for (const [sub, subValue] of Object.entries(typographySubVars(name, trimmedValue) ?? {})) {
        root.style.setProperty(sub, subValue)
      }
    }
  }

  // For brand CSS variables, synchronously sync state.theme so that any subsequent
  // recomputeAndApplyAll (e.g. from addPalette / deletePalette) reads the updated value
  // via buildPaletteVars. Without this, state.theme keeps the stale JSON value and the
  // next recompute regenerates the old CSS variable, reverting the user's change.
  // updateBrandValue also clears any stale delta entries for the updated key.
  if (isBrandVar(cssVarName)) {
    updateBrandValue(cssVarName, trimmedValue)
    // The DOM mirror above is not enough: the export reads state.theme, so the opposite mode has
    // to be written into the JSON too or it ships the stale value.
    if (layerCounterpart) {
      updateBrandValue(layerCounterpart, trimmedValue)
    }
  } else if (isUIKitVar) {
    // Capture the current DTCG ref BEFORE the write for the on-tone interceptor.
    // updateUIKitValue overwrites the value, so we must read it first.
    const oldDtcgRef =
      !resolvedNoOTC && cssVarName.includes('_properties_colors_')
        ? readCurrentDtcgRef(cssVarName)
        : null

    updateUIKitValue(cssVarName, trimmedValue)

    // Fire on-tone interceptor after write (uses old ref captured above)
    if (!resolvedNoOTC && cssVarName.includes('_properties_colors_')) {
      checkForOnToneConflict(cssVarName, trimmedValue, oldDtcgRef, resolvedImmediate)
    }
  }

  // For immediate (non-slider) interactions, skip the outer debounce and fire
  // the global-ref check right away so the modal appears without delay.
  if (resolvedImmediate && isUIKitVar && cssVarName.includes('_components_')) {
    if (!resolvedNoGRC) {
      checkForGlobalRef(cssVarName, trimmedValue, true)
    }
    if (!shouldBeSilent && !suppressEvents) {
      pendingCssVars.add(cssVarName)
      fireBatchedEvent()
    }
    return true
  }

  // Debounce delta tracking to avoid thrashing during rapid slider movement.
  cssVarDebounceTimers[cssVarName] = setTimeout(() => {
    if (!resolvedNoGRC && isUIKitVar && cssVarName.includes('_components_')) {
      checkForGlobalRef(cssVarName, trimmedValue, false)
    }

    // Schedule a compliance scan when brand vars change (color/opacity edits)
    if (isBrandVar(cssVarName)) {
      getVarsStore().scheduleComplianceScan()
    }

    // Dispatch event to notify components of CSS variable updates
    if (!shouldBeSilent && !suppressEvents) {
      pendingCssVars.add(cssVarName)
      fireBatchedEvent()
    } else if (!shouldBeSilent) {
      pendingCssVars.add(cssVarName)
    }

    delete cssVarDebounceTimers[cssVarName]
  }, UPDATE_DEBOUNCE_MS)

  return true
}

/**
 * Updates multiple CSS variables at once
 *
 * @param vars - Map of CSS variable names to values
 * @param tokens - Optional tokens object for auto-fixing
 * @param silent - If true, don't dispatch cssVarsUpdated event (for bulk updates)
 * @returns Number of successfully updated variables
 */
export function updateCssVars(
  vars: Record<string, string>,
  tokens?: JsonValue,
  silent?: boolean,
): number {
  let successCount = 0
  for (const [cssVar, value] of Object.entries(vars)) {
    if (updateCssVar(cssVar, value, tokens, silent)) {
      successCount++
    }
  }
  return successCount
}

/**
 * Tries to fix a brand CSS variable value by finding a matching token
 */
function tryFixBrandVarValue(cssVarName: string, value: string, tokens?: JsonValue): string | null {
  const trimmed = value.trim()

  // If it's a hex color, try to find matching token
  if (/^#?[0-9a-f]{6}$/i.test(trimmed)) {
    if (tokens) {
      const tokenMatch = findTokenByHex(trimmed, tokens)
      if (tokenMatch) {
        // Always use scale key - findTokenByHex returns scale in the scale property
        const scaleKey =
          tokenMatch.scale || (tokenMatch.family.startsWith('scale-') ? tokenMatch.family : null)
        if (scaleKey) {
          const normalizedLevel =
            tokenMatch.level === '1000' ? '1000' : String(tokenMatch.level).padStart(3, '0')
          return `var(--recursica_tokens_colors_${scaleKey}_${normalizedLevel})`
        }
        // If no scale found, try to resolve alias to scale key
        const tokensRoot = (isJsonObject(tokens) && tokens.tokens) || tokens
        const colorsRoot = isJsonObject(tokensRoot) ? tokensRoot.colors : undefined
        const resolvedScaleKey = isJsonObject(colorsRoot)
          ? Object.keys(colorsRoot).find((key) => {
              if (!key.startsWith('scale-')) return false
              const scale = colorsRoot[key]
              return isJsonObject(scale) && scale.alias === tokenMatch.family
            })
          : undefined
        if (resolvedScaleKey) {
          const normalizedLevel =
            tokenMatch.level === '1000' ? '1000' : String(tokenMatch.level).padStart(3, '0')
          return `var(--recursica_tokens_colors_${resolvedScaleKey}_${normalizedLevel})`
        }
        // Last resort: use tokenToCssVar which will handle it
        // Try new format first (colors/...)
        let tokenName = `colors/${tokenMatch.family}/${tokenMatch.level}`
        let cssVar = tokenToCssVar(tokenName, tokens)
        // If that didn't work and we have old format tokens, try old format (color/...)
        const legacyColors = getJsonPath(tokens, ['tokens', 'colors'])
        if (!cssVar && legacyColors) {
          tokenName = `color/${tokenMatch.family}/${tokenMatch.level}`
          cssVar = tokenToCssVar(tokenName, tokens)
        }
        // If still no CSS var and we have old format, generate old format CSS var directly
        if (!cssVar && legacyColors && !tokenMatch.scale) {
          const normalizedLevel =
            tokenMatch.level === '1000' ? '1000' : String(tokenMatch.level).padStart(3, '0')
          return `var(--recursica_tokens_color_${tokenMatch.family}_${normalizedLevel})`
        }
        if (cssVar) return cssVar
      }
    }
  }

  // If it looks like a token name, try to convert it
  // Pass tokens to resolve aliases to scale keys
  if (trimmed.includes('/')) {
    const tokenRef = tokenToCssVar(trimmed, tokens)
    if (tokenRef) return tokenRef
  }

  return null
}

/**
 * Removes a CSS variable
 *
 * @param cssVarName - The CSS variable name to remove
 * @param silent - If true, don't dispatch cssVarsUpdated event (for bulk updates)
 */
export function removeCssVar(cssVarName: string, silent?: boolean): void {
  const root = document.documentElement
  root.style.removeProperty(cssVarName)

  // Also remove unprefixed version if it exists
  if (cssVarName.startsWith('--recursica_')) {
    const unprefixed = cssVarName.replace('--recursica_', '--')
    root.style.removeProperty(unprefixed)
  }

  // Ensure UIKit removal syncs with JSON store
  const isUIKitVar =
    cssVarName.includes('_ui-kit_') &&
    (cssVarName.includes('_components_') || cssVarName.includes('_globals_'))
  if (isUIKitVar) {
    removeUIKitValue(cssVarName)
  }

  // Dispatch event to notify components of CSS variable removal
  // But suppress during bulk updates to prevent infinite loops
  if (!silent && !suppressEvents) {
    pendingCssVars.add(cssVarName)
    fireBatchedEvent()
  } else if (!silent) {
    // During suppression, just track the var for later batching
    pendingCssVars.add(cssVarName)
  }
}
