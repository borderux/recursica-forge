/**
 * TypeSample
 *
 * Renders a single typography preview (e.g. H1, Body) and delegates
 * chips and editing UX to TypeControls. Resolves the effective style from
 * brand.typography entries (or legacy Theme records), token overrides, and
 * user per-style choices.
 */
import { useEffect, useMemo, useState, type JSX } from 'react'
import { useVars } from '../vars/VarsContext'
import { readOverrides, type TokenOverrides } from '../theme/tokenOverrides'
import TypeControls from './TypeControls'
import { readChoices, writeChoices, type TypeChoices } from './typeChoices'
import { flatEntryValue, getTokenValueWithOverrides } from './typeTokenValues'

type Style = React.CSSProperties

import { readCssVar } from '../../core/css/readCssVar'
import {
  parseTokenReference,
  type TokenReferenceContext,
} from '../../core/utils/tokenReferenceParser'
import { buildTokenIndex } from '../../core/resolvers/tokens'
import { brandRoot } from '../../core/types/brand'
import {
  getJsonPath,
  isJsonObject,
  objectAt,
  type JsonObject,
  type JsonValue,
} from '../../core/types/json'
import { fontRootOf } from '../tokens/font/fontTokenRoot'

function pxOrUndefined(value?: string) {
  if (!value) return undefined
  if (/px$|em$|rem$|%$/.test(value)) return value
  if (!Number.isNaN(Number(value))) return `${value}px`
  return value
}

// helpers moved to TypeControls

function extractBaseFamily(value?: string): string | undefined {
  if (!value) return undefined
  const base = String(value).split(',')[0] || ''
  return base.replace(/["']/g, '').trim()
}

function isFontAvailable(family?: string): boolean {
  try {
    if (!family) return true
    const api = document.fonts
    if (!api || typeof api.check !== 'function') return true
    return api.check(`12px "${family}"`)
  } catch {
    return true
  }
}

/** Legacy Theme records (`{ name, mode, value }`), indexed by name. */
type ThemeIndex = Record<string, JsonObject>

function resolveThemeValue(
  ref: JsonValue | undefined,
  overrides: TokenOverrides,
  tokens: JsonObject,
  themeIndex: ThemeIndex,
): string | number | undefined {
  if (ref == null) return undefined
  if (typeof ref === 'string' || typeof ref === 'number') return ref
  if (isJsonObject(ref)) {
    const coll = ref.collection
    const name = ref.name
    if (typeof name !== 'string') return undefined
    if (coll === 'Tokens') {
      if (name in overrides) return overrides[name]
      return flatEntryValue(tokens, name)
    }
    if (coll === 'Theme') {
      const entry = themeIndex[name]
      if (!entry) return undefined
      return resolveThemeValue(entry.value, overrides, tokens, themeIndex)
    }
  }
  return undefined
}

function getThemeEntry(
  prefix: string,
  prop: 'size' | 'font-family' | 'letter-spacing' | 'weight' | 'weight-normal' | 'line-height',
  theme: JsonValue,
): JsonObject | undefined {
  const map: Record<string, string> = {
    'subtitle-1': 'subtitle',
    'subtitle-2': 'subtitle-small',
    'body-1': 'body',
    'body-2': 'body-small',
  }
  const key = `[modes][Light][font/${map[prefix] || prefix}/${prop}]`
  const recRoot = objectAt(theme, 'brand', 'RecursicaBrand') ?? objectAt(theme, 'RecursicaBrand')
  return objectAt(recRoot, key)
}

/** The token name of a `{ collection: 'Tokens', name }` reference, else undefined. */
function tokensRefName(ref: JsonValue | undefined): string | undefined {
  if (isJsonObject(ref) && ref.collection === 'Tokens' && typeof ref.name === 'string')
    return ref.name
  return undefined
}

function getTokenNameFor(
  prefix: string,
  prop: 'size' | 'font-family' | 'letter-spacing' | 'weight' | 'line-height',
  theme: JsonValue,
): string | undefined {
  const rec =
    prop === 'weight'
      ? getThemeEntry(prefix, 'weight', theme) || getThemeEntry(prefix, 'weight-normal', theme)
      : getThemeEntry(prefix, prop, theme)
  return tokensRefName(rec?.value)
}

function getBrandTypographySpec(theme: JsonValue, prefix: string): JsonObject | undefined {
  const typ = brandRoot(theme)?.typography
  if (!typ) return undefined
  const base = getJsonPath(typ, [prefix, '$value'])
  if (base) return isJsonObject(base) ? base : undefined
  if (prefix.startsWith('body')) return objectAt(typ, 'body', 'normal', '$value')
  return undefined
}

function getTokenNameFromBrand(
  theme: JsonValue,
  prefix: string,
  field: 'fontSize' | 'fontWeight' | 'letterSpacing',
): string | undefined {
  const spec = getBrandTypographySpec(theme, prefix)
  if (!spec) return undefined
  const v = field === 'fontWeight' ? (spec.fontWeight ?? spec.weight) : spec[field]
  return tokensRefName(v)
}

function findFontTokenNameByNumericValue(
  tokens: JsonValue,
  kind: 'size' | 'letter-spacing' | 'weight',
  value: number,
): string | undefined {
  const bucket = objectAt(fontRootOf(tokens), kind)
  if (!bucket) return undefined
  // allow small epsilon for floats
  const epsilon = 1e-6
  for (const [short, rec] of Object.entries(bucket)) {
    const raw = Number(objectAt(rec)?.$value)
    if (Number.isFinite(raw) && Math.abs(raw - value) < epsilon) {
      return `font/${kind}/${short}`
    }
  }
  return undefined
}

// letter order moved into TypeControls

export default function TypeSample({
  tag,
  text,
  prefix,
}: {
  label: string
  tag: keyof JSX.IntrinsicElements
  text: string
  prefix: string
}) {
  const Tag = tag
  const [livePreview, setLivePreview] = useState<Partial<Style> | null>(null)
  // Rely on VarsContext subscription to re-render when overrides or choices change
  const { tokens, theme } = useVars()
  // removed choicesVersion state (not needed)
  const overrides = useMemo(() => readOverrides(), [])

  const hasLineHeightDefault = useMemo(() => {
    return !!Object.values(tokens).find(
      (e) => isJsonObject(e) && e.name === 'font/line-height/default',
    )
  }, [tokens])
  // lineHeight options are ordered when rendering the select

  // Seed per-style choices from JSON on first mount if missing
  useEffect(() => {
    const cur = readChoices()
    const existing = cur[prefix] || {}
    const spec = getBrandTypographySpec(theme, prefix) ?? {}
    let changed = false
    const nextEntry: TypeChoices[string] = { ...existing }

    // family literal
    if (!nextEntry.family && typeof spec.fontFamily === 'string' && spec.fontFamily.trim()) {
      nextEntry.family = spec.fontFamily
      changed = true
    }
    // size token short
    if (!nextEntry.size) {
      const tokenName =
        getTokenNameFromBrand(theme, prefix, 'fontSize') ||
        (typeof spec.fontSize === 'number'
          ? findFontTokenNameByNumericValue(tokens, 'size', Number(spec.fontSize))
          : undefined) ||
        getTokenNameFor(prefix, 'size', theme) ||
        'font/size/md'
      if (tokenName) {
        nextEntry.size = tokenName.split('/').pop()
        changed = true
      }
    }
    // weight token short
    if (!nextEntry.weight) {
      const tokenName =
        getTokenNameFromBrand(theme, prefix, 'fontWeight') ||
        (typeof spec.fontWeight === 'number'
          ? findFontTokenNameByNumericValue(tokens, 'weight', Number(spec.fontWeight))
          : undefined) ||
        getTokenNameFor(prefix, 'weight', theme) ||
        'font/weight/regular'
      if (tokenName) {
        nextEntry.weight = tokenName.split('/').pop()
        changed = true
      }
    }
    // spacing token short
    if (!nextEntry.spacing) {
      const tokenName =
        getTokenNameFromBrand(theme, prefix, 'letterSpacing') ||
        (typeof spec.letterSpacing === 'number'
          ? findFontTokenNameByNumericValue(tokens, 'letter-spacing', Number(spec.letterSpacing))
          : undefined) ||
        getTokenNameFor(prefix, 'letter-spacing', theme) ||
        'font/letter-spacing/default'
      if (tokenName) {
        nextEntry.spacing = tokenName.split('/').pop()
        changed = true
      }
    }
    // line-height short (optional)
    if (!nextEntry.lineHeight) {
      const tokenName = getTokenNameFor(prefix, 'line-height', theme)
      if (tokenName) {
        nextEntry.lineHeight = tokenName.split('/').pop()
        changed = true
      } else if (hasLineHeightDefault) {
        nextEntry.lineHeight = 'default'
        changed = true
      }
    }

    if (changed) {
      const merged = { ...cur, [prefix]: nextEntry }
      writeChoices(merged)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, tokens])

  // options
  // Options moved into TypeControls

  const themeIndex = useMemo(() => {
    const bucket: ThemeIndex = {}
    const rec =
      objectAt(theme, 'brand', 'RecursicaBrand') ?? objectAt(theme, 'RecursicaBrand') ?? {}
    Object.values(rec).forEach((e) => {
      if (isJsonObject(e) && typeof e.name === 'string') bucket[e.name] = e
    })
    return bucket
  }, [theme])
  // resolve current style
  const familyRec = getThemeEntry(prefix, 'font-family', theme)
  const sizeRec = getThemeEntry(prefix, 'size', theme)
  const spacingRec = getThemeEntry(prefix, 'letter-spacing', theme)
  const weightRec =
    getThemeEntry(prefix, 'weight', theme) || getThemeEntry(prefix, 'weight-normal', theme)
  const resolveBraceRefToTokenValue = (ref: JsonValue | undefined): string | number | undefined => {
    try {
      if (typeof ref !== 'string') return undefined
      const context: TokenReferenceContext = {
        currentMode: 'light', // TypeSample doesn't have mode context, default to light
        tokenIndex: buildTokenIndex(tokens),
        theme,
      }
      const parsed = parseTokenReference(ref, context)
      if (!parsed || parsed.type !== 'token' || parsed.path.length < 2 || parsed.path[0] !== 'font')
        return undefined
      const name = `font/${parsed.path.slice(1).join('/')}`
      return getTokenValueWithOverrides(name, overrides, tokens)
    } catch {
      return undefined
    }
  }
  const currentStyle: Style = (() => {
    // Prefer brand.typography if provided, else fall back to theme entries
    const spec = getBrandTypographySpec(theme, prefix)
    const fam = (() => {
      const v = spec?.fontFamily
      const refName = tokensRefName(v)
      if (refName) {
        const resolved = getTokenValueWithOverrides(
          refName.replace(/^token\./, ''),
          overrides,
          tokens,
        )
        if (resolved != null) return resolved
      }
      const fromString = resolveBraceRefToTokenValue(v)
      if (fromString != null) return fromString
      const fallback =
        spec?.fontFamily ?? resolveThemeValue(familyRec?.value, overrides, tokens, themeIndex)
      // As a last resort, try to resolve string-like token refs that slipped through
      if (typeof fallback === 'string') {
        const again = resolveBraceRefToTokenValue(fallback)
        if (again != null) return again
      }
      return fallback
    })()
    const size = (() => {
      const fromString = resolveBraceRefToTokenValue(spec?.fontSize)
      if (fromString != null) return fromString
      return spec?.fontSize ?? resolveThemeValue(sizeRec?.value, overrides, tokens, themeIndex)
    })()
    const spacing = (() => {
      const fromString = resolveBraceRefToTokenValue(spec?.letterSpacing)
      if (fromString != null) return fromString
      return (
        spec?.letterSpacing ?? resolveThemeValue(spacingRec?.value, overrides, tokens, themeIndex)
      )
    })()
    const weight = (() => {
      const fromString = resolveBraceRefToTokenValue(spec?.fontWeight ?? spec?.weight)
      if (fromString != null) return fromString
      return (
        spec?.fontWeight ??
        spec?.weight ??
        resolveThemeValue(weightRec?.value, overrides, tokens, themeIndex)
      )
    })()
    const cssVarName = (() => {
      const map: Record<string, string> = {
        'subtitle-1': 'subtitle',
        'subtitle-2': 'subtitle-small',
        'body-1': 'body',
        'body-2': 'body-small',
      }
      return map[prefix] || prefix
    })()
    const base: Style = {
      fontFamily:
        typeof fam === 'string' && fam
          ? fam
          : readCssVar(`--recursica_brand_typography_${cssVarName}-font-family`) ||
            'system-ui, -apple-system, Segoe UI, Roboto, Arial',
      fontSize:
        typeof size === 'number' || typeof size === 'string'
          ? pxOrUndefined(String(size))
          : pxOrUndefined(readCssVar(`--recursica_brand_typography_${cssVarName}-font-size`)),
      fontWeight:
        typeof weight === 'number' || typeof weight === 'string'
          ? weight
          : readCssVar(`--recursica_brand_typography_${cssVarName}-font-weight`) || 400,
      letterSpacing:
        typeof spacing === 'number'
          ? `${spacing}em`
          : typeof spacing === 'string'
            ? spacing
            : pxOrUndefined(
                readCssVar(`--recursica_brand_typography_${cssVarName}-font-letter-spacing`),
              ),
      lineHeight: (() => {
        const fromSpec = spec?.lineHeight
        if (typeof fromSpec === 'number') return fromSpec
        if (typeof fromSpec === 'string') {
          const fromString = resolveBraceRefToTokenValue(fromSpec)
          if (fromString != null) return fromString
          return fromSpec
        }
        const rec = getThemeEntry(prefix, 'line-height', brandRoot(theme) ?? theme)
        const v = resolveThemeValue(rec?.value, overrides, tokens, themeIndex)
        return typeof v === 'number' || typeof v === 'string'
          ? v
          : readCssVar(`--recursica_brand_typography_${cssVarName}-line-height`)
      })(),
      margin: '0',
    }
    // Apply per-style saved choices so only this style is affected
    const choices = readChoices()
    const c = choices[prefix]
    if (c) {
      if (c.family) base.fontFamily = c.family
      if (c.size) {
        const tokenName = `font/size/${c.size}`
        const v = getTokenValueWithOverrides(tokenName, overrides, tokens)
        if (typeof v === 'number' || typeof v === 'string') base.fontSize = pxOrUndefined(String(v))
      }
      const lhChoice = c.lineHeight
      if (lhChoice) {
        const tokenName = `font/line-height/${lhChoice}`
        const v = getTokenValueWithOverrides(tokenName, overrides, tokens)
        if (typeof v === 'number' || typeof v === 'string') base.lineHeight = v
      }
      if (c.weight) {
        const tokenName = `font/weight/${c.weight}`
        const v = getTokenValueWithOverrides(tokenName, overrides, tokens)
        if (typeof v === 'number' || typeof v === 'string') base.fontWeight = v
      }
      if (c.spacing) {
        const tokenName = `font/letter-spacing/${c.spacing}`
        const v = getTokenValueWithOverrides(tokenName, overrides, tokens)
        if (typeof v === 'number') base.letterSpacing = `${v}em`
        else if (typeof v === 'string') base.letterSpacing = v
      }
    }
    return base
  })()

  // token names
  // const familyToken = getTokenNameFor(prefix, 'font-family', theme)
  const brandSpec = getBrandTypographySpec(theme, prefix)
  let sizeToken =
    getTokenNameFromBrand(theme, prefix, 'fontSize') ||
    (typeof brandSpec?.fontSize === 'number'
      ? findFontTokenNameByNumericValue(tokens, 'size', Number(brandSpec.fontSize))
      : undefined) ||
    getTokenNameFor(prefix, 'size', theme)
  let weightToken =
    getTokenNameFromBrand(theme, prefix, 'fontWeight') ||
    (typeof brandSpec?.fontWeight === 'number'
      ? findFontTokenNameByNumericValue(tokens, 'weight', Number(brandSpec.fontWeight))
      : undefined) ||
    getTokenNameFor(prefix, 'weight', theme)
  let spacingToken =
    getTokenNameFromBrand(theme, prefix, 'letterSpacing') ||
    (typeof brandSpec?.letterSpacing === 'number'
      ? findFontTokenNameByNumericValue(tokens, 'letter-spacing', Number(brandSpec.letterSpacing))
      : undefined) ||
    getTokenNameFor(prefix, 'letter-spacing', theme)
  let lineHeightToken = getTokenNameFor(prefix, 'line-height', theme)

  // Default fallbacks when JSON lacks a mapping
  if (!sizeToken) sizeToken = 'font/size/md'
  if (!weightToken) weightToken = 'font/weight/regular'
  if (!spacingToken) spacingToken = 'font/letter-spacing/default'
  if (!lineHeightToken && hasLineHeightDefault) lineHeightToken = 'font/line-height/default'

  // preview style when editing
  const previewStyle: Style = useMemo(() => {
    return livePreview ? { ...currentStyle, ...livePreview } : currentStyle
  }, [currentStyle, livePreview])

  const previewFamily = extractBaseFamily(previewStyle.fontFamily as string)
  const fontAvailable = isFontAvailable(previewFamily)

  return (
    <div
      style={{
        border: '1px solid var(--layers-layer-1-properties-border-color)',
        borderRadius: 8,
        padding: 16,
      }}
    >
      <Tag style={previewStyle}>{text}</Tag>
      {!fontAvailable && previewFamily && (
        <div style={{ marginTop: 6 }}>
          <span
            style={{
              display: 'inline-block',
              fontSize: 11,
              border: '1px solid var(--layers-layer-1-properties-border-color)',
              borderRadius: 999,
              padding: '2px 8px',
              color: 'var(--layers-layer-1-elements-text-color)',
              opacity: 'var(--layers-layer-1-elements-text-low-emphasis)',
            }}
          >
            Font unavailable in Recursica Forge, displaying fallback from Mantine
          </span>
        </div>
      )}
      <TypeControls
        prefix={prefix}
        currentStyle={previewStyle}
        sizeToken={sizeToken}
        weightToken={weightToken}
        spacingToken={spacingToken}
        lineHeightToken={lineHeightToken}
        hasLineHeightDefault={hasLineHeightDefault}
        overrides={overrides}
        tokens={tokens}
        onPreview={setLivePreview}
      />
    </div>
  )
}
