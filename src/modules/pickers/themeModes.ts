import { brandModes } from '../../core/types/brand'
import { isJsonObject, objectAt, type JsonObject, type JsonValue } from '../../core/types/json'

/**
 * The object holding `light` / `dark` in a theme copy that is about to be mutated. A theme
 * document always has one (the brand root itself for the legacy shape), so a missing one is an
 * error rather than something to paper over.
 */
export function themeModesForEdit(theme: JsonObject): JsonObject {
  const modes = brandModes(theme)
  if (!modes) throw new Error('Theme document has no brand modes')
  return modes
}

/** The `colors` group of a tokens document (`tokens.colors`), or an empty object. */
export function tokenColorScales(tokens: JsonValue | undefined): JsonObject {
  return objectAt(tokens, 'tokens', 'colors') ?? {}
}

/** The scale key (`scale-NN`) whose `alias` is `family`, if any. */
export function findScaleKeyByAlias(colors: JsonObject, family: string): string | undefined {
  return Object.keys(colors).find((key) => {
    if (!key.startsWith('scale-')) return false
    const scale = colors[key]
    return isJsonObject(scale) && scale.alias === family
  })
}

/** The opacity tokens group (`tokens.opacities`, or the legacy singular `tokens.opacity`). */
export function tokenOpacities(tokens: JsonValue | undefined): JsonObject {
  return objectAt(tokens, 'tokens', 'opacities') ?? objectAt(tokens, 'tokens', 'opacity') ?? {}
}
