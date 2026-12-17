/**
 * Token lookups shared by TypeSample and TypeControls: resolve a slash-separated token name
 * (e.g. `font/size/md`) against the overrides first, then the tokens document.
 */
import { isJsonObject, type JsonObject, type JsonValue } from '../../core/types/json'
import type { TokenOverrides } from '../theme/tokenOverrides'

/** `value` when it is a string or number, otherwise undefined. */
export function scalarValue(value: JsonValue | undefined): string | number | undefined {
  return typeof value === 'string' || typeof value === 'number' ? value : undefined
}

/** The `value` of the first `{ name, value }` record among the document's top-level entries. */
export function flatEntryValue(tokens: JsonObject, name: string): string | number | undefined {
  const entry = Object.values(tokens).find((e) => isJsonObject(e) && e.name === name)
  return isJsonObject(entry) ? scalarValue(entry.value) : undefined
}

export function getTokenValueWithOverrides(
  name: string | undefined,
  overrides: TokenOverrides,
  tokens: JsonObject,
): string | number | undefined {
  if (!name) return undefined
  if (Object.prototype.hasOwnProperty.call(overrides, name)) return overrides[name]
  // Fallback 1: flat map structure
  const flat = Object.values(tokens).find((e) => isJsonObject(e) && e.name === name)
  if (isJsonObject(flat)) return scalarValue(flat.value)
  // Fallback 2: nested tokens structure tokens.tokens.*
  const path = name.replace(/^token\./, '').split('/')
  let cur: JsonValue | undefined = tokens.tokens || tokens
  for (const seg of path) {
    if (cur == null) return undefined
    cur = isJsonObject(cur) ? cur[seg] : undefined
  }
  const val = isJsonObject(cur) && '$value' in cur ? cur.$value : cur
  if (typeof val === 'number' || typeof val === 'string') return val
  if (isJsonObject(val)) return scalarValue(val.value)
  return undefined
}
