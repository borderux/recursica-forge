/**
 * Types for the JSON documents Forge reads and writes: recursica_tokens.json,
 * recursica_brand.json and recursica_ui-kit.json (see docs/RECURSICA_JSON_SPEC.md), plus anything
 * else parsed from JSON. Values coming out of these documents are `JsonValue`; narrow them with
 * the guards below before using them as a specific shape.
 */

export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonValue[] | JsonObject
export interface JsonObject {
  [key: string]: JsonValue | undefined
}

/** A DTCG design token: any object with a `$value` (DTCG 2025.10). Everything else is a group. */
export interface DtcgToken extends JsonObject {
  $value: JsonValue
  $type?: string
  $description?: string
  $extensions?: JsonObject
  $deprecated?: boolean | string
}

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isDtcgToken(value: unknown): value is DtcgToken {
  return isJsonObject(value) && '$value' in value
}

/** Walks `obj` along `path` (an array of keys, or a dot-separated string). */
export function getJsonPath(obj: JsonValue | undefined, path: string | readonly string[]) {
  const keys = typeof path === 'string' ? path.split('.') : path
  let node: JsonValue | undefined = obj
  for (const key of keys) {
    if (!isJsonObject(node)) return undefined
    node = node[key]
  }
  return node
}

/** The object at `keys` below `value` (or `value` itself with no keys), else undefined. */
export function objectAt(value: JsonValue | undefined, ...keys: string[]): JsonObject | undefined {
  const node = getJsonPath(value, keys)
  return isJsonObject(node) ? node : undefined
}

/** `parent[key]` as an object, replacing a missing or non-object value with a new `{}`. */
export function ensureObject(parent: JsonObject, key: string): JsonObject {
  const existing = parent[key]
  if (isJsonObject(existing)) return existing
  const created: JsonObject = {}
  parent[key] = created
  return created
}

/** A token's truthy `$value`, otherwise the node itself (the `node.$value || node` idiom). */
export function unwrapValue(node: JsonValue | undefined): JsonValue | undefined {
  if (isJsonObject(node) && node.$value) return node.$value
  return node
}
