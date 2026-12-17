import { getJsonPath, isJsonObject } from '../types/json'
import type { JsonObject, JsonValue } from '../types/json'

export type JsonLike = JsonObject

export type TokenIndex = {
  get: (path: string) => JsonValue | undefined
}

/** A value `resolveBraceRef` can end on: a literal string or number, or nothing. */
export type ResolvedRef = string | number | undefined

export function buildTokenIndex(tokens: JsonLike | null | undefined): TokenIndex {
  const root: JsonValue = tokens?.tokens || tokens || {}
  const tokenValue = (...keys: string[]): JsonValue | undefined => {
    const token = getJsonPath(root, keys)
    return isJsonObject(token) ? token.$value : undefined
  }
  const get = (path: string): JsonValue | undefined => {
    const parts = String(path || '')
      .split('/')
      .filter(Boolean)
    if (parts.length === 0) return undefined
    const [head, ...rest] = parts
    switch (head) {
      case 'color':
      case 'colors': {
        // color/scale-XX/level, colors/scale-XX/level, or the older color/family/level
        const [scaleOrFamily, level] = rest
        return tokenValue('colors', scaleOrFamily, level)
      }
      case 'opacity':
      case 'opacities': {
        const [name] = rest
        return tokenValue('opacities', name) || tokenValue('opacity', name)
      }
      case 'size':
      case 'sizes': {
        const [name] = rest
        return tokenValue('sizes', name) || tokenValue('size', name)
      }
      case 'font': {
        const [kind, key] = rest
        // Handle pluralized font keys
        if (kind === 'weights' || kind === 'weight')
          return tokenValue('font', 'weights', key) || tokenValue('font', 'weight', key)
        if (kind === 'sizes' || kind === 'size')
          return tokenValue('font', 'sizes', key) || tokenValue('font', 'size', key)
        if (kind === 'letter-spacings' || kind === 'letter-spacing')
          return (
            tokenValue('font', 'letter-spacings', key) || tokenValue('font', 'letter-spacing', key)
          )
        if (kind === 'line-heights' || kind === 'line-height')
          return tokenValue('font', 'line-heights', key) || tokenValue('font', 'line-height', key)
        if (kind === 'typefaces' || kind === 'typeface')
          return tokenValue('font', 'typefaces', key) || tokenValue('font', 'typeface', key)
        if (kind === 'cases') return tokenValue('font', 'cases', key)
        if (kind === 'decorations') return tokenValue('font', 'decorations', key)
        if (kind === 'family') return tokenValue('font', 'family', key)
        return undefined
      }
      default:
        return undefined
    }
  }
  return { get }
}

export function resolveBraceRef(
  ref: unknown,
  tokenIndex: TokenIndex,
  themeAccessor?: (path: string) => unknown,
  depth = 0,
): ResolvedRef {
  if (depth > 8) return undefined
  if (ref == null) return undefined
  if (typeof ref === 'number') return ref
  if (typeof ref === 'object') {
    const tokenValue = '$value' in ref ? ref.$value : undefined
    const plainValue = 'value' in ref ? ref.value : undefined
    return resolveBraceRef(tokenValue ?? plainValue ?? ref, tokenIndex, themeAccessor, depth + 1)
  }
  if (typeof ref !== 'string' && typeof ref !== 'boolean') return undefined
  const s = String(ref).trim()
  if (!s) return undefined
  if (!s.startsWith('{') || !s.endsWith('}')) {
    return s
  }

  const inner = s.slice(1, -1).trim()

  // Try themeAccessor if it's a theme/brand reference
  if (/^(theme|brand)\./i.test(inner) && themeAccessor) {
    const themePath = inner.replace(/^(theme|brand)\./i, '').trim()
    const themeVal = themeAccessor(themePath)
    if (themeVal !== undefined) {
      return resolveBraceRef(themeVal, tokenIndex, themeAccessor, depth + 1)
    }
  }

  // Strip prefixes (tokens, token, theme, brand) and normalize separators
  const cleanPath = inner
    .replace(/^(tokens|token|theme|brand)\./i, '')
    .replace(/[.]/g, '/')
    .replace(/\/+/, '/')
  const tokenVal = tokenIndex.get(cleanPath)
  if (tokenVal !== undefined) {
    return resolveBraceRef(tokenVal, tokenIndex, themeAccessor, depth + 1)
  }

  return s
}
