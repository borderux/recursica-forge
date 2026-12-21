/**
 * tokenOverrides.ts
 *
 * Thin event-dispatch layer for notifying components when token values change. Token values
 * themselves are stored by `updateToken`, which records them in the CSS delta.
 *
 * Events
 * - Dispatches 'tokenOverridesChanged' with detail { name, value, all } when a token changes,
 *   and { all, reset: true } when they are cleared
 */
import { clearCustomFonts } from '../type/fontUtils'

/** Tells listeners that a token changed. Call it after `updateToken`, which stores the value. */
export function announceTokenChange(name: string, value: number | string) {
  window.dispatchEvent(
    new CustomEvent('tokenOverridesChanged', { detail: { name, value, all: {} } }),
  )
}

export function clearOverrides(initialAll?: unknown) {
  // Clear custom fonts and their @font-face rules
  clearCustomFonts()

  // Clear other ephemeral client-side state
  localStorage.removeItem('recursica_type_token_choices')

  let payload: object = {}
  if (initialAll && typeof initialAll === 'object') {
    const maybeEntries: unknown[] = Object.values(initialAll)
    const first = maybeEntries[0]
    if (
      maybeEntries.length &&
      typeof first === 'object' &&
      first !== null &&
      'name' in first &&
      'value' in first
    ) {
      const map: Record<string, unknown> = {}
      for (const e of maybeEntries) {
        if (e && typeof e === 'object' && 'name' in e && typeof e.name === 'string') {
          map[e.name] = 'value' in e ? e.value : undefined
        }
      }
      payload = map
    } else {
      payload = initialAll
    }
  }
  window.dispatchEvent(
    new CustomEvent('tokenOverridesChanged', { detail: { all: payload, reset: true } }),
  )
}
