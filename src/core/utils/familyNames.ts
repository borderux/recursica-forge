/**
 * Family Name Helpers
 *
 * Read/write color family display names via CSS vars instead of localStorage.
 * The CSS var `--recursica_tokens_colors_{scaleKey}_family-name` holds the
 * user-facing display name (e.g., "Blue", "Brand Primary").
 *
 * These helpers replace all direct `localStorage.getItem('family-friendly-names')` usage.
 */

import { tokenColorFamilyName } from '../css/cssVarBuilder'
import { readCssVar } from '../css/readCssVar'
import { getVarsStore } from '../store/varsStore'
import { isJsonObject, type JsonObject, type JsonValue } from '../types/json'

/**
 * Get the display name for a color scale by scaleKey.
 * @param scaleKey — e.g., 'scale-05'
 * @returns The display name (e.g., "Blue") or undefined if not set
 */
export function getFamilyName(scaleKey: string): string | undefined {
  const cssVar = tokenColorFamilyName(scaleKey)
  const value = readCssVar(cssVar)
  return value || undefined
}

function resolveTokensRoot(tokens: JsonValue | undefined): JsonObject {
  if (!isJsonObject(tokens)) return {}
  const inner = tokens.tokens
  if (isJsonObject(inner) && (inner.colors || inner.font || inner.sizes || inner.opacities)) {
    return inner
  }
  return tokens
}

/**
 * Get a map of ALL family names { alias → displayName } by scanning CSS vars.
 * Reads from the store's in-memory tokens if no tokensJson is provided.
 */
export function getAllFamilyNames(tokensJson?: JsonValue): Record<string, string> {
  const names: Record<string, string> = {}
  let tokensRoot: JsonObject
  if (tokensJson) {
    tokensRoot = resolveTokensRoot(tokensJson)
  } else {
    try {
      const store = getVarsStore()
      const state = store.getState()
      tokensRoot = resolveTokensRoot(state.tokens)
    } catch {
      tokensRoot = {}
    }
  }
  const colorsRoot = tokensRoot.colors

  if (isJsonObject(colorsRoot)) {
    Object.keys(colorsRoot).forEach((scaleKey) => {
      if (!scaleKey.startsWith('scale-')) return
      const scale = colorsRoot[scaleKey]
      if (!isJsonObject(scale)) return
      const alias = (typeof scale.alias === 'string' && scale.alias) || scaleKey

      // Check JSON extensions first!
      const friendlyNameExt = isJsonObject(scale.$extensions)
        ? scale.$extensions['com.recursica.friendlyName']
        : undefined
      if (friendlyNameExt && typeof friendlyNameExt === 'string') {
        names[alias] = friendlyNameExt
        names[scaleKey] = friendlyNameExt
        return
      }

      // Read display name from CSS var (source of truth)
      const cssVar = tokenColorFamilyName(scaleKey)
      const displayName = readCssVar(cssVar)
      if (displayName) {
        const formatted = displayName
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c: string) => c.toUpperCase())
        names[alias] = formatted
        names[scaleKey] = formatted
      } else {
        // Format scale alias as display name when custom name is not set
        const formatted = alias.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())
        names[alias] = formatted
        names[scaleKey] = formatted
      }
    })
  }

  return names
}

/**
 * Find the scaleKey for a given alias (e.g., 'blue' → 'scale-05').
 */
export function findScaleKeyByAlias(alias: string, tokensJson?: JsonValue): string | undefined {
  let tokensRoot: JsonObject
  if (tokensJson) {
    tokensRoot = resolveTokensRoot(tokensJson)
  } else {
    try {
      const store = getVarsStore()
      const state = store.getState()
      tokensRoot = resolveTokensRoot(state.tokens)
    } catch {
      return undefined
    }
  }
  const colorsRoot = tokensRoot.colors
  if (!isJsonObject(colorsRoot)) return undefined
  return Object.keys(colorsRoot).find((key) => {
    const scale = colorsRoot[key]
    return isJsonObject(scale) && (scale.alias === alias || key === alias)
  })
}

/**
 * Set the display name for a color scale by scaleKey.
 * Writes to the CSS var and tracks the change in the delta.
 * @param scaleKey — e.g., 'scale-05'
 * @param displayName — e.g., "Brand Primary"
 */
export function setFamilyName(scaleKey: string, displayName: string): void {
  const cssVar = tokenColorFamilyName(scaleKey)
  document.documentElement.style.setProperty(cssVar, displayName)
}

/**
 * Set the display name for a color family by alias.
 * Looks up the scaleKey, writes the CSS var, and dispatches the event.
 * @param alias — e.g., 'blue'
 * @param displayName — e.g., "Sky Blue"
 * @param tokensJson — optional tokens JSON for lookup
 */
export function setFamilyNameByAlias(
  alias: string,
  displayName: string,
  tokensJson?: JsonValue,
): void {
  const scaleKey = findScaleKeyByAlias(alias, tokensJson)
  if (scaleKey) {
    setFamilyName(scaleKey, displayName)
    const store = getVarsStore()
    const currentTokens = store.getState().tokens
    const root = resolveTokensRoot(currentTokens)
    const scale = isJsonObject(root.colors) ? root.colors[scaleKey] : undefined
    if (isJsonObject(scale)) {
      const extensions: JsonObject = isJsonObject(scale.$extensions) ? scale.$extensions : {}
      scale.$extensions = extensions
      if (extensions['com.recursica.friendlyName'] !== displayName) {
        extensions['com.recursica.friendlyName'] = displayName
        store.setTokens(currentTokens)
      }
    }
  }
  // Always dispatch event so listeners update
  window.dispatchEvent(
    new CustomEvent('familyNamesChanged', { detail: getAllFamilyNames(tokensJson) }),
  )
}

/**
 * Delete the family name for a color scale.
 */
export function deleteFamilyName(scaleKey: string): void {
  const cssVar = tokenColorFamilyName(scaleKey)
  document.documentElement.style.removeProperty(cssVar)
}

/**
 * Update the family name for a color family: delete old, set new.
 * Used during renames where the alias changes.
 */
export function renameFamilyName(
  oldAlias: string,
  newAlias: string,
  displayName: string,
  tokensJson?: JsonValue,
): void {
  // Remove old name if it was on a different scale
  const oldScaleKey = findScaleKeyByAlias(oldAlias, tokensJson)
  // Set new name
  const newScaleKey = findScaleKeyByAlias(newAlias, tokensJson)
  if (oldScaleKey && oldScaleKey !== newScaleKey) {
    deleteFamilyName(oldScaleKey)
  }
  if (newScaleKey) {
    setFamilyName(newScaleKey, displayName)
  }
  window.dispatchEvent(
    new CustomEvent('familyNamesChanged', { detail: getAllFamilyNames(tokensJson) }),
  )
}
