/**
 * tokenOverrides.ts
 *
 * Thin event-dispatch layer for notifying components when token values change.
 * Previously used localStorage ('token-overrides') for persistence;
 * now all persistence is handled by the CSS delta system (recursica_css_delta).
 *
 * Events
 * - Dispatches 'tokenOverridesChanged' with detail { name, value, all }
 *   on set; and { all, reset: true } when cleared
 */
import { clearCustomFonts } from '../type/fontUtils'

export type TokenOverrides = Record<string, number | string>

/** @deprecated — overrides are no longer persisted separately. Returns empty object. */
export function readOverrides(): TokenOverrides {
  return {}
}

/** @deprecated — overrides are now tracked by the CSS delta system. No-op. */
export function writeOverrides(_next: TokenOverrides) {
  // No-op: persistence handled by delta system
}

/** @deprecated — use updateToken() which tracks in the CSS delta automatically. Dispatches event only. */
export function setOverride(name: string, value: number | string) {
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
