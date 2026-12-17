import { objectAt, type JsonObject, type JsonValue } from '../../../core/types/json'

/**
 * The `font` group of a tokens document, wrapped in `tokens` or not. A detached `{}` when the
 * document has none, so writes to it are dropped.
 */
export function fontRootOf(tokens: JsonValue | undefined): JsonObject {
  return objectAt(tokens, 'tokens', 'font') ?? objectAt(tokens, 'font') ?? {}
}

/** The typeface group under its plural name or the legacy singular one. */
export function typefacesOf(fontRoot: JsonObject): JsonObject {
  return objectAt(fontRoot, 'typefaces') ?? objectAt(fontRoot, 'typeface') ?? {}
}
