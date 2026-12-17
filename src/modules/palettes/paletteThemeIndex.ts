/**
 * A flat index of the token values under each mode's palettes, keyed
 * `<Light|Dark>::palette/<palette>/<level>/…` — the lookup the palette editors use to read which
 * token a palette level points at.
 */
import { brandModes } from '../../core/types/brand'
import { isDtcgToken, isJsonObject, objectAt, type JsonValue } from '../../core/types/json'

export type PaletteThemeIndex = Record<string, { value: JsonValue }>

/** Records every token `$value` under `node` in `index`, keyed `<mode>::<prefix>/<path>`. */
export function indexPaletteValues(
  index: PaletteThemeIndex,
  node: JsonValue | undefined,
  prefix: string,
  modeLabel: 'Light' | 'Dark',
): void {
  if (!isJsonObject(node)) return
  if (isDtcgToken(node)) {
    index[`${modeLabel}::${prefix}`] = { value: node.$value }
    return
  }
  Object.keys(node).forEach((k) =>
    indexPaletteValues(index, node[k], prefix ? `${prefix}/${k}` : k, modeLabel),
  )
}

/** The index for a brand document's `modes.light.palettes` and `modes.dark.palettes`. */
export function buildPaletteThemeIndex(themeJson: JsonValue | undefined): PaletteThemeIndex {
  const index: PaletteThemeIndex = {}
  const modes = brandModes(themeJson)
  // Canonical structure: brand.modes.light.palettes → prefix 'palette' (singular, DTCG path)
  indexPaletteValues(index, objectAt(modes, 'light', 'palettes'), 'palette', 'Light')
  indexPaletteValues(index, objectAt(modes, 'dark', 'palettes'), 'palette', 'Dark')
  return index
}
