/** Lookups into the color scales (`tokens.colors.scale-NN`) of the tokens document. */
import { objectAt, type JsonObject, type JsonValue } from '../../core/types/json'

/** The color scales, `tokens.colors`, of the tokens document. */
export const colorScales = (tokensJson: JsonValue | undefined): JsonObject =>
  objectAt(tokensJson, 'tokens', 'colors') ?? {}

/** The key of the scale whose `alias` is `alias`, if any. */
export function scaleKeyForAlias(colorsRoot: JsonObject, alias: string): string | undefined {
  return Object.keys(colorsRoot).find(
    (scaleKey) => scaleKey.startsWith('scale-') && objectAt(colorsRoot, scaleKey)?.alias === alias,
  )
}
