import type { JsonLike } from './tokens'
import { buildTokenIndex, resolveBraceRef } from './tokens'
import { getJsonPath, isJsonObject, jsonToString } from '../types/json'
import type { JsonValue } from '../types/json'
import {
  extractBraceContent,
  parseTokenReference,
  resolveTokenReferenceToCssVar,
  type TokenReferenceContext,
} from '../utils/tokenReferenceParser'
import { brandTypography, tokenFont } from '../css/cssVarBuilder'

// Dynamically import fontUtils to avoid circular dependencies
let getCachedFontFamilyName: ((name: string) => string) | null = null

// Initialize the import promise once
if (typeof window !== 'undefined') {
  import('../../modules/type/fontUtils')
    .then((module) => {
      getCachedFontFamilyName = module.getCachedFontFamilyName
    })
    .catch(() => {
      // Fallback: provide a simple function that returns just the font name
      getCachedFontFamilyName = (name: string) => {
        if (!name || !name.trim()) return name
        const trimmed = name.trim()
        return trimmed.includes(' ') ? `"${trimmed}"` : trimmed
      }
    })
}

// Helper function to safely get cached font family name
function safeGetCachedFontFamilyName(name: string): string {
  if (getCachedFontFamilyName) {
    return getCachedFontFamilyName(name)
  }
  if (!name || !name.trim()) return name
  const trimmed = name.trim()
  // If the value contains a comma, treat as a CSS font stack:
  // quote the font name part if needed, preserve the generic family keyword
  if (trimmed.includes(',')) {
    const [fontPart, ...rest] = trimmed.split(',').map((s) => s.trim())
    const clean = fontPart.replace(/^["']|["']$/g, '')
    const quotedName = clean.includes(' ') ? `"${clean}"` : clean
    return `${quotedName}, ${rest.join(', ')}`
  }
  const clean = trimmed.replace(/^["']|["']$/g, '')
  return clean.includes(' ') ? `"${clean}"` : clean
}

export type TypographyChoices = Record<
  string,
  {
    family?: string
    size?: string
    weight?: string
    spacing?: string
    lineHeight?: string
    style?: string
    transform?: string
    decoration?: string
  }
>

const TYPOGRAPHY_CHOICE_FIELDS = [
  'family',
  'size',
  'weight',
  'spacing',
  'lineHeight',
  'style',
  'transform',
  'decoration',
] as const

/** The typography choices held in parsed JSON, keeping only string-valued fields of object entries. */
export function toTypographyChoices(value: JsonValue): TypographyChoices {
  const choices: TypographyChoices = {}
  if (!isJsonObject(value)) return choices
  for (const [key, entry] of Object.entries(value)) {
    if (!isJsonObject(entry)) continue
    const choice: TypographyChoices[string] = {}
    for (const field of TYPOGRAPHY_CHOICE_FIELDS) {
      const fieldValue = entry[field]
      if (typeof fieldValue === 'string') choice[field] = fieldValue
    }
    choices[key] = choice
  }
  return choices
}

export function buildTypographyVars(
  tokens: JsonLike,
  theme: JsonLike,
  overrides: Record<string, JsonValue> | undefined,
  choices: TypographyChoices | undefined,
): { vars: Record<string, string>; familiesToLoad: string[] } {
  const tokenIndex = buildTokenIndex(tokens)
  const troot = theme?.brand ? theme.brand : theme
  const ttyp = getJsonPath(troot, ['typography'])
  const fontTokens = getJsonPath(tokens, ['tokens', 'font'])
  // The styles are whatever the brand defines, so adding or removing one is a data change, not a
  // code change. Falls back to the original list only for a brand with no typography at all.
  const PREFIXES = isJsonObject(ttyp) ? Object.keys(ttyp).filter((k) => !k.startsWith('$')) : []
  if (PREFIXES.length === 0)
    PREFIXES.push('h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'body', 'caption', 'overline')
  const usedFamilies = new Set<string>()
  const vars: Record<string, string> = {}
  const readChoices = choices || {}

  // Read overrides — the delta system now handles persistence via tokensJson
  const effectiveOverrides: Record<string, JsonValue> = overrides ?? {}

  // Map of category names to their plural forms
  const pluralMap: Record<string, string> = {
    size: 'sizes',
    sizes: 'sizes',
    weight: 'weights',
    weights: 'weights',
    'letter-spacing': 'letter-spacings',
    'letter-spacings': 'letter-spacings',
    'line-height': 'line-heights',
    'line-heights': 'line-heights',
    typeface: 'typefaces',
    typefaces: 'typefaces',
    cases: 'cases',
    decorations: 'decorations',
    styles: 'styles',
    family: 'family', // Keep family as-is
  }

  // Emit CSS variables for font tokens so Brand can reference them via var(--recursica_tokens_font_*)
  // Deleted font families (no longer persisted — always empty on fresh load)
  const deletedFamilies: Record<string, true> = {}

  const emitCategory = (category: string, unitHint?: string) => {
    const pluralCategory = pluralMap[category] || category
    // Try plural first, then singular for backwards compatibility
    const cat = getJsonPath(fontTokens, [pluralCategory]) || getJsonPath(fontTokens, [category])
    Object.keys(isJsonObject(cat) ? cat : {}).forEach((short) => {
      if (short.startsWith('$')) return
      // Skip if this font family/typeface is marked as deleted
      const tokenName = `font/${category}/${short}`
      if (deletedFamilies[tokenName]) {
        // Skip creating CSS variable for deleted font family
        return
      }

      // Check if there's an override value first
      const overrideKey = `font/${category}/${short}`
      const overrideValue = effectiveOverrides[overrideKey]

      // Use override value if it exists, otherwise use token value
      let valueStr: string | undefined = undefined
      const overrideText = jsonToString(overrideValue)
      if (overrideValue !== null && overrideText?.trim()) {
        valueStr = overrideText
      } else {
        const raw = getJsonPath(cat, [short, '$value'])
        // Handle array values for font families (e.g., ["Lexend", "sans-serif"]) - take first element
        if (category === 'family' || category === 'typeface' || category === 'typefaces') {
          if (Array.isArray(raw) && raw.length > 0) {
            valueStr = typeof raw[0] === 'string' ? raw[0] : ''
          } else if (typeof raw === 'string') {
            valueStr = raw
          }
        } else if (typeof raw === 'string') {
          valueStr = raw
        } else if (typeof raw === 'number') {
          valueStr = unitHint ? `${raw}${unitHint}` : String(raw)
        } else if (isJsonObject(raw)) {
          const val = raw.value
          const unit = typeof raw.unit === 'string' ? raw.unit : undefined
          if (typeof val === 'number')
            valueStr = unit ? `${val}${unit}` : unitHint ? `${val}${unitHint}` : String(val)
          else if (typeof val === 'string') valueStr = unit ? `${val}${unit}` : String(val)
        }
      }

      // For font families/typefaces, skip if:
      // 1. Explicitly deleted (in deletedFamilies)
      // 2. Override is explicitly null/empty (user deleted it)
      // 3. No value found (neither override nor token has a value)
      if (category === 'family' || category === 'typeface' || category === 'typefaces') {
        if (
          overrideValue === null ||
          (overrideValue !== undefined && jsonToString(overrideValue)?.trim() === '')
        ) {
          return
        }
        if (!valueStr) {
          return
        }
      }
      if (typeof valueStr === 'string' && valueStr) {
        // For font families/typefaces, use the cached actual font-family name from CSS
        if (category === 'family' || category === 'typeface' || category === 'typefaces') {
          // Strip any existing quotes from the value before formatting
          // The value might have quotes from JSON, but we want to format it fresh
          const cleanValue = valueStr.trim().replace(/^["']|["']$/g, '')
          valueStr = safeGetCachedFontFamilyName(cleanValue)
        }
        // Use plural form for CSS var name
        vars[tokenFont(pluralCategory, short)] = valueStr
      }
    })
  }
  emitCategory('family') // string font-family stack
  emitCategory('typefaces') // specific font family name (plural)
  emitCategory('sizes', 'px') // numeric → px (plural)
  emitCategory('weights') // numeric or named (plural)
  emitCategory('letter-spacings') // (plural) — unit is carried by the token dimension
  emitCategory('line-heights') // unitless or string (plural)
  emitCategory('cases') // text case values
  emitCategory('decorations') // text decoration values
  emitCategory('styles') // font style values

  // Also emit CSS variables from overrides for font families/typefaces
  // This ensures custom-added font families and overridden values get CSS variables
  // Only create CSS variables for font families that exist in overrides
  Object.keys(effectiveOverrides).forEach((name) => {
    if (name.startsWith('font/typeface/') || name.startsWith('font/family/')) {
      const key = name.replace('font/typeface/', '').replace('font/family/', '')
      const category = name.startsWith('font/typeface/') ? 'typeface' : 'family'
      const overrideValue = effectiveOverrides[name]

      // Handle array values (e.g., ["Lexend", "sans-serif"]) - take first element
      let value: string
      if (Array.isArray(overrideValue) && overrideValue.length > 0) {
        value = typeof overrideValue[0] === 'string' ? overrideValue[0] : ''
      } else {
        value = jsonToString(overrideValue || '') ?? ''
      }

      // Skip if deleted
      const tokenName = `font/${category}/${key}`
      if (deletedFamilies[tokenName]) return

      // Only create CSS variable if value is not empty
      // Empty values mean the font family was deleted
      if (value && value.trim()) {
        // For font families/typefaces, use the cached actual font-family name from CSS
        if (category === 'family' || category === 'typeface' || category === 'typefaces') {
          // Strip any existing quotes from the value before formatting
          // The value might be stored with quotes, but we want to format it fresh
          const cleanValue = value.trim().replace(/^["']|["']$/g, '')
          const finalValue = safeGetCachedFontFamilyName(cleanValue)
          const pluralCategory = category === 'typeface' ? 'typefaces' : category
          vars[tokenFont(pluralCategory, key)] = finalValue
        } else {
          const pluralCategory = category === 'typeface' ? 'typefaces' : category
          vars[tokenFont(pluralCategory, key)] = value
          // Backwards compatibility
          if (pluralCategory !== category) {
            vars[tokenFont(category, key)] = value
          }
        }
      }
    }
  })

  const getFontToken = (path: string): JsonValue | undefined => {
    // Allow overrides of font tokens using the same flat key naming used elsewhere
    const parts = path.split('/')
    const name = (() => {
      const [kind, key] = [parts[0], parts[1]]
      if (!kind || !key) return undefined
      return `font/${kind}/${key}`
    })()
    if (name && Object.hasOwn(effectiveOverrides, name)) return effectiveOverrides[name]
    return tokenIndex.get(`font/${parts[0]}/${parts[1]}`)
  }

  const familyTokens: Record<string, string> = (() => {
    const src = getJsonPath(fontTokens, ['family'])
    const map: Record<string, string> = {}
    Object.entries(isJsonObject(src) ? src : {}).forEach(([short, token]) => {
      const val = jsonToString(getJsonPath(token, ['$value']) || '') ?? ''
      if (val) map[short] = val
    })
    return map
  })()
  const findOverrideForFamilyLiteral = (literal: JsonValue | undefined): string | undefined => {
    if (!literal) return undefined
    const entry = Object.entries(familyTokens).find(([, val]) => val === literal)
    if (!entry) return undefined
    const short = entry[0]
    const ov = overrides ? overrides[`font/family/${short}`] : undefined
    return typeof ov === 'string' && ov.trim() ? ov : undefined
  }

  const extractTokenRef = (
    ref: JsonValue | undefined,
  ): {
    category:
      'family' | 'typeface' | 'size' | 'weight' | 'letter-spacing' | 'line-height' | 'brand-fonts'
    suffix: string
  } | null => {
    const s =
      typeof ref === 'string'
        ? ref.trim()
        : isJsonObject(ref)
          ? (jsonToString((ref.$value ?? ref.value) || '') ?? '').trim()
          : ''
    if (!s) return null
    const inner = extractBraceContent(s) || s

    // Handle brand.fonts.* references (new architecture: brand owns sequencing)
    const brandFontsMatch = inner.match(/^brand\.fonts\.([a-z0-9\-_]+)$/i)
    if (brandFontsMatch) return { category: 'brand-fonts', suffix: brandFontsMatch[1] }

    // Map of categories to their plural forms for matching
    const catMap: Array<{
      singular: 'family' | 'typeface' | 'size' | 'weight' | 'letter-spacing' | 'line-height'
      plural: string
    }> = [
      { singular: 'family', plural: 'families' },
      { singular: 'typeface', plural: 'typefaces' },
      { singular: 'size', plural: 'sizes' },
      { singular: 'weight', plural: 'weights' },
      { singular: 'letter-spacing', plural: 'letter-spacings' },
      { singular: 'line-height', plural: 'line-heights' },
    ]
    for (const { singular, plural } of catMap) {
      // Try both singular and plural forms (e.g., tokens.font.typeface.primary or tokens.font.typefaces.primary)
      const re = new RegExp(
        `^(?:tokens|token)\\.font\\.(?:${singular}|${plural})\\.([a-z0-9\\-_]+)$`,
        'i',
      )
      const m = inner.match(re)
      if (m) return { category: singular, suffix: m[1] }
      const varRe = new RegExp(
        `^var\\(\\s*--tokens-font-(?:${singular}|${plural})-([a-z0-9\\-_]+)\\s*\\)\\s*$`,
        'i',
      )
      const mv = s.match(varRe)
      if (mv) return { category: singular, suffix: mv[1] }
    }
    return null
  }

  const resolveTokenRef = (ref: JsonValue | undefined): JsonValue | undefined => {
    if (typeof ref === 'string') {
      const parsed = parseTokenReference(ref)
      if (
        parsed &&
        parsed.type === 'token' &&
        parsed.path.length >= 2 &&
        parsed.path[0] === 'font'
      ) {
        const path = parsed.path.slice(1).join('/')
        return getFontToken(path)
      }
    }
    return resolveBraceRef(ref, tokenIndex)
  }

  const findTokenByCategoryAndValue = (
    value: JsonValue | undefined,
    category: string,
  ): string | null => {
    if (value == null) return null
    const valStr = (jsonToString(value) ?? '').trim()
    if (!valStr) return null

    // If it's a token reference string (e.g., {tokens.font.decorations.none}), resolve it to CSS variable
    if (valStr.startsWith('{') && valStr.endsWith('}')) {
      const context: TokenReferenceContext = {
        theme,
        currentMode: 'light',
      }
      const cssVar = resolveTokenReferenceToCssVar(valStr, context)
      if (cssVar) return cssVar
    }

    // If it's already a CSS variable, return as-is
    if (valStr.startsWith('var(')) {
      return valStr
    }

    // Otherwise, try to find token by matching value
    const pluralCategory = pluralMap[category] || category
    const src = getJsonPath(fontTokens, [pluralCategory]) || getJsonPath(fontTokens, [category])
    for (const [key, token] of Object.entries(isJsonObject(src) ? src : {})) {
      if (key.startsWith('$')) continue
      const tokenVal = getJsonPath(token, ['$value'])
      if (tokenVal == null) continue
      if (jsonToString(tokenVal)?.trim() === valStr) {
        return `var(--recursica_tokens_font_${pluralCategory}_${key})`
      }
    }
    return null
  }

  PREFIXES.forEach((p) => {
    const mapKey: Record<string, string> = {
      'subtitle-1': 'subtitle',
      'subtitle-2': 'subtitle-small',
      'body-1': 'body',
      'body-2': 'body-small',
    }
    const brandKey = mapKey[p] || p
    // Choices were stored under the old numbered names (body-1, subtitle-1), so look there too.
    const legacyKey = Object.keys(mapKey).find((k) => mapKey[k] === brandKey)
    const spec = getJsonPath(ttyp, [brandKey, '$value'])
    const specAt = (key: string) => getJsonPath(spec, [key])
    const ch = readChoices[p] || (legacyKey ? readChoices[legacyKey] : undefined) || {}
    // Use brandKey for CSS variable names to match recursica_brand.json naming
    const cssVarPrefix = brandKey

    const familyFromChoice = (() => {
      const v = ch.family
      return typeof v === 'string' && v.trim() ? v : undefined
    })()
    const familyResolvedFromTokenRef = (() => {
      const v = specAt('fontFamily')
      if (isJsonObject(v)) {
        if (v.collection === 'Tokens' && typeof v.name === 'string') {
          const name = v.name.replace(/^token\./, '')
          const parts = name.split('/').slice(1) // drop leading 'font'
          if (parts[0] === 'typeface' && parts[1]) return getFontToken(`typeface/${parts[1]}`)
          if (parts[0] === 'family' && parts[1]) return getFontToken(`family/${parts[1]}`)
        }
      }
      const strResolved = resolveTokenRef(v)
      if (typeof strResolved !== 'undefined') return strResolved
      return undefined
    })()
    const defaultFamily = (() => {
      // New architecture: primary font is at brand.fonts.primary
      if (getJsonPath(troot, ['fonts', 'primary', '$value']))
        return `var(--recursica_brand_fonts_primary)`
      // Legacy fallback
      return getFontToken('typeface/primary') ?? getFontToken('family/primary') ?? undefined
    })()
    const defaultSize = (() => getFontToken('size/md') ?? 16)()
    const defaultWeight = (() => getFontToken('weight/regular') ?? 400)()
    const defaultSpacing = (() => getFontToken('letter-spacing/default') ?? 0)()
    const defaultLineHeight = (() => getFontToken('line-height/default') ?? 'normal')()

    const family =
      familyFromChoice ??
      familyResolvedFromTokenRef ??
      findOverrideForFamilyLiteral(specAt('fontFamily')) ??
      resolveTokenRef(specAt('fontFamily')) ??
      specAt('fontFamily') ??
      defaultFamily
    const sizeChoice = ch.size ? getFontToken(`size/${ch.size}`) : undefined
    const size =
      sizeChoice != null
        ? sizeChoice
        : (resolveTokenRef(specAt('fontSize')) ?? specAt('fontSize') ?? defaultSize)
    const weightChoice = ch.weight ? getFontToken(`weight/${ch.weight}`) : undefined
    const weight =
      weightChoice != null
        ? weightChoice
        : (resolveTokenRef(specAt('fontWeight') ?? specAt('weight')) ??
          specAt('fontWeight') ??
          specAt('weight') ??
          defaultWeight)
    const spacingChoice = ch.spacing ? getFontToken(`letter-spacing/${ch.spacing}`) : undefined
    const spacing =
      spacingChoice != null
        ? spacingChoice
        : (resolveTokenRef(specAt('letterSpacing')) ?? specAt('letterSpacing') ?? defaultSpacing)
    const lineHeightChoice = ch.lineHeight
      ? getFontToken(`line-height/${ch.lineHeight}`)
      : undefined
    const lineHeight =
      lineHeightChoice != null
        ? lineHeightChoice
        : (resolveTokenRef(specAt('lineHeight')) ?? specAt('lineHeight') ?? defaultLineHeight)

    const styleChoice = ch.style ? getFontToken(`styles/${ch.style}`) : undefined
    const style =
      styleChoice != null
        ? styleChoice
        : (resolveTokenRef(specAt('fontStyle')) ?? specAt('fontStyle') ?? 'normal')

    const transformChoice = ch.transform ? getFontToken(`cases/${ch.transform}`) : undefined
    const transformValue = specAt('textTransform') ?? specAt('textCase') ?? specAt('textcase')
    const transform =
      transformChoice != null
        ? transformChoice
        : (resolveTokenRef(transformValue) ?? transformValue ?? 'none')

    const decorationChoice = ch.decoration
      ? getFontToken(`decorations/${ch.decoration}`)
      : undefined
    const decoration =
      decorationChoice != null
        ? decorationChoice
        : (resolveTokenRef(specAt('textDecoration')) ?? specAt('textDecoration') ?? 'none')

    // Prefer token references where possible - always try to extract from spec first
    const familyToken =
      extractTokenRef(specAt('fontFamily')) ||
      (familyFromChoice ? extractTokenRef(familyFromChoice) : null)
    // For choices, construct token reference directly from the choice key
    const sizeToken =
      extractTokenRef(specAt('fontSize')) ||
      (sizeChoice != null ? { category: 'size' as const, suffix: ch.size } : null)
    const weightToken =
      extractTokenRef(specAt('fontWeight') ?? specAt('weight')) ||
      (weightChoice != null ? { category: 'weight' as const, suffix: ch.weight } : null)
    const spacingToken =
      extractTokenRef(specAt('letterSpacing')) ||
      (spacingChoice != null ? { category: 'letter-spacing' as const, suffix: ch.spacing } : null)
    const lineHeightToken =
      extractTokenRef(specAt('lineHeight')) ||
      (lineHeightChoice != null
        ? { category: 'line-height' as const, suffix: ch.lineHeight }
        : null)
    const styleToken =
      extractTokenRef(specAt('fontStyle')) ||
      (styleChoice != null ? { category: 'styles' as const, suffix: ch.style } : null)
    const transformToken =
      extractTokenRef(specAt('textTransform')) ||
      (transformChoice != null ? { category: 'cases' as const, suffix: ch.transform } : null)
    const decorationToken =
      extractTokenRef(specAt('textDecoration')) ||
      (decorationChoice != null
        ? { category: 'decorations' as const, suffix: ch.decoration }
        : null)

    // Helper to find token by value for fallback
    const findTokenByValue = (
      value: JsonValue | undefined,
      category: 'family' | 'typeface' | 'size' | 'weight' | 'letter-spacing' | 'line-height',
    ): string | null => {
      if (value == null) return null
      const valStr = (jsonToString(value) ?? '').trim()
      if (!valStr) return null
      // Map singular category to plural for token lookup
      const categoryToPlural: Record<string, string> = {
        family: 'families',
        typeface: 'typefaces',
        size: 'sizes',
        weight: 'weights',
        'letter-spacing': 'letter-spacings',
        'line-height': 'line-heights',
      }
      const pluralCategory = categoryToPlural[category] || category
      // Try plural form first, then singular for backwards compatibility
      const src = getJsonPath(fontTokens, [pluralCategory]) || getJsonPath(fontTokens, [category])
      for (const [key, token] of Object.entries(isJsonObject(src) ? src : {})) {
        if (key.startsWith('$')) continue
        const tokenVal = getJsonPath(token, ['$value'])
        if (tokenVal == null) continue
        let tokenValStr: string | undefined
        if (typeof tokenVal === 'string') tokenValStr = tokenVal
        else if (typeof tokenVal === 'number') tokenValStr = String(tokenVal)
        else if (isJsonObject(tokenVal)) {
          const v = tokenVal.value
          const u = typeof tokenVal.unit === 'string' ? tokenVal.unit : undefined
          if (typeof v === 'number') tokenValStr = u ? `${v}${u}` : String(v)
          else if (typeof v === 'string') tokenValStr = u ? `${v}${u}` : String(v)
        }
        if (tokenValStr && tokenValStr.trim() === valStr) {
          // Use plural form for CSS var name
          return `var(--recursica_tokens_font_${pluralCategory}_${key})`
        }
      }
      return null
    }

    const brandPrefix = brandTypography(cssVarPrefix, '')
    const shortPrefix = brandPrefix
    // Map singular category to plural form for CSS var names
    const categoryToPlural: Record<string, string> = {
      family: 'families',
      typeface: 'typefaces',
      size: 'sizes',
      weight: 'weights',
      'letter-spacing': 'letter-spacings',
      'line-height': 'line-heights',
    }
    // Always generate font-family CSS var, even if family is null (use default)
    // Helper to resolve token reference to actual value
    const resolveTokenRefToValue = (tokenRef: string): string => {
      // If it's a var() reference, extract the CSS variable name and look it up
      const varMatch = tokenRef.match(/var\s*\(\s*(--[^)]+?)\s*\)/)
      if (varMatch) {
        const tokenCssVar = varMatch[1].trim()
        // Look up the actual value from vars (token CSS variables are set earlier)
        const actualValue = vars[tokenCssVar]
        if (actualValue) {
          return actualValue
        }
        // If not found in vars, return the token reference as fallback
        // (This shouldn't happen normally, but provides safety)
        return tokenRef
      }
      // If not a var() reference, return as-is
      return tokenRef
    }

    let brandVal: string | null = null
    if (familyToken) {
      if (familyToken.category === 'brand-fonts') {
        // brand.fonts.primary → var(--recursica_brand_fonts_primary)
        brandVal = `var(--recursica_brand_fonts_${familyToken.suffix})`
      } else {
        const pluralCategory = categoryToPlural[familyToken.category] || familyToken.category
        brandVal = `var(--recursica_tokens_font_${pluralCategory}_${familyToken.suffix})`
      }
    } else if (family != null) {
      brandVal = findTokenByValue(family, 'typeface') || findTokenByValue(family, 'family')
    }

    // For brand vars, resolve token reference to actual value (font name with fallbacks)
    if (brandVal) {
      const resolvedValue = resolveTokenRefToValue(brandVal)
      vars[`${brandPrefix}font-family`] = resolvedValue
      vars[`${shortPrefix}font-family`] = resolvedValue
    } else {
      // Fallback to default token reference - ensure we always have a font-family
      const defaultFamilyToken = getFontToken('typeface/primary') ?? getFontToken('family/primary')
      if (defaultFamilyToken) {
        const defaultToken =
          findTokenByValue(defaultFamilyToken, 'typeface') ||
          findTokenByValue(defaultFamilyToken, 'family')
        if (defaultToken) {
          const resolvedValue = resolveTokenRefToValue(defaultToken)
          vars[`${brandPrefix}font-family`] = resolvedValue
          vars[`${shortPrefix}font-family`] = resolvedValue
        } else {
          // Last resort: use typefaces-primary or families-primary token directly
          const primaryTypefaceToken =
            findTokenByValue('primary', 'typeface') || findTokenByValue('primary', 'family')
          if (primaryTypefaceToken) {
            const resolvedValue = resolveTokenRefToValue(primaryTypefaceToken)
            vars[`${brandPrefix}font-family`] = resolvedValue
            vars[`${shortPrefix}font-family`] = resolvedValue
          }
        }
      } else {
        // Absolute last resort: try to find any typeface token
        const anyTypefaceToken =
          findTokenByValue('primary', 'typeface') || findTokenByValue('primary', 'family')
        if (anyTypefaceToken) {
          const resolvedValue = resolveTokenRefToValue(anyTypefaceToken)
          vars[`${brandPrefix}font-family`] = resolvedValue
          vars[`${shortPrefix}font-family`] = resolvedValue
        }
      }
    }
    if (typeof family === 'string' && family.trim()) usedFamilies.add(family)
    else if (brandVal && typeof brandVal === 'string' && !brandVal.startsWith('var('))
      usedFamilies.add(String(brandVal))
    if (size != null) {
      const brandVal = sizeToken
        ? `var(--recursica_tokens_font_${categoryToPlural[sizeToken.category] || sizeToken.category}_${sizeToken.suffix})`
        : findTokenByValue(size, 'size')

      // For brand vars, always use token reference
      if (brandVal) {
        vars[`${brandPrefix}font-size`] = brandVal
        vars[`${shortPrefix}font-size`] = brandVal
      } else {
        // Fallback to default token reference
        const defaultSize = getFontToken('size/md')
        if (defaultSize) {
          const defaultToken = findTokenByValue(defaultSize, 'size')
          if (defaultToken) {
            vars[`${brandPrefix}font-size`] = defaultToken
            vars[`${shortPrefix}font-size`] = defaultToken
          } else {
            vars[`${brandPrefix}font-size`] = 'var(--recursica_tokens_font_sizes_md)'
            vars[`${shortPrefix}font-size`] = 'var(--recursica_tokens_font_sizes_md)'
          }
        }
      }
    }
    if (weight != null) {
      const brandVal = weightToken
        ? `var(--recursica_tokens_font_${categoryToPlural[weightToken.category] || weightToken.category}_${weightToken.suffix})`
        : findTokenByValue(weight, 'weight')

      // For brand vars, always use token reference
      if (brandVal) {
        vars[`${brandPrefix}font-weight`] = brandVal
        vars[`${shortPrefix}font-weight`] = brandVal
      } else {
        // Fallback to default token reference
        vars[`${brandPrefix}font-weight`] = 'var(--recursica_tokens_font_weights_regular)'
        vars[`${shortPrefix}font-weight`] = 'var(--recursica_tokens_font_weights_regular)'
      }
    }
    if (spacing != null) {
      const brandVal = spacingToken
        ? `var(--recursica_tokens_font_${categoryToPlural[spacingToken.category] || spacingToken.category}_${spacingToken.suffix})`
        : findTokenByValue(spacing, 'letter-spacing')

      // For brand vars, always use token reference
      if (brandVal) {
        vars[`${brandPrefix}font-letter-spacing`] = brandVal
        vars[`${shortPrefix}font-letter-spacing`] = brandVal
      } else {
        // Fallback to default token reference
        vars[`${brandPrefix}font-letter-spacing`] =
          'var(--recursica_tokens_font_letter-spacings_default)'
        vars[`${shortPrefix}font-letter-spacing`] =
          'var(--recursica_tokens_font_letter-spacings_default)'
      }
    }
    if (lineHeight != null) {
      const brandVal = lineHeightToken
        ? `var(--recursica_tokens_font_${categoryToPlural[lineHeightToken.category] || lineHeightToken.category}_${lineHeightToken.suffix})`
        : findTokenByValue(lineHeight, 'line-height')

      // For brand vars, always use token reference
      if (brandVal) {
        vars[`${brandPrefix}line-height`] = brandVal
        vars[`${shortPrefix}line-height`] = brandVal
      } else {
        // Fallback to default token reference
        vars[`${brandPrefix}line-height`] = 'var(--recursica_tokens_font_line-heights_default)'
        vars[`${shortPrefix}line-height`] = 'var(--recursica_tokens_font_line-heights_default)'
      }
    }

    // Add font-style, text-transform, text-decoration to brand vars
    if (style != null) {
      const brandVal = styleToken
        ? `var(--recursica_tokens_font_styles_${styleToken.suffix})`
        : findTokenByCategoryAndValue(style, 'styles')
      if (brandVal) {
        vars[`${brandPrefix}font-style`] = brandVal
      } else {
        const styleText = jsonToString(style)
        if (styleText !== undefined) vars[`${brandPrefix}font-style`] = styleText
      }
    }

    if (transform != null) {
      let brandVal: string | null
      if (transformToken) {
        brandVal = `var(--recursica_tokens_font_cases_${transformToken.suffix})`
      } else {
        brandVal = findTokenByCategoryAndValue(transform, 'cases')
        // If still not found and transform is a token reference string, try to resolve it directly
        if (
          !brandVal &&
          typeof transform === 'string' &&
          transform.trim().startsWith('{') &&
          transform.trim().endsWith('}')
        ) {
          const context: TokenReferenceContext = {
            theme,
            currentMode: 'light',
          }
          brandVal = resolveTokenReferenceToCssVar(transform.trim(), context)
        }
      }
      if (brandVal) {
        // `cases.original` resolves to `unset` in the export (no CSS keyword for "render the
        // text as authored"), so aliasing it here is safe — it defers to text-transform's
        // inherited/initial value, same as `cases.original` itself.
        vars[`${brandPrefix}text-transform`] = brandVal
      }
    }

    if (decoration != null) {
      let brandVal: string | null
      if (decorationToken) {
        brandVal = `var(--recursica_tokens_font_decorations_${decorationToken.suffix})`
      } else {
        brandVal = findTokenByCategoryAndValue(decoration, 'decorations')
        // If still not found and decoration is a token reference string, try to resolve it directly
        if (
          !brandVal &&
          typeof decoration === 'string' &&
          decoration.trim().startsWith('{') &&
          decoration.trim().endsWith('}')
        ) {
          const context: TokenReferenceContext = {
            theme,
            currentMode: 'light',
          }
          brandVal = resolveTokenReferenceToCssVar(decoration.trim(), context)
        }
      }
      if (brandVal) {
        vars[`${brandPrefix}text-decoration`] = brandVal
      } else {
        // `decorations.none` carries the real keyword `none`, so this alias resolves and is the
        // right default for "no decoration".
        vars[`${brandPrefix}text-decoration`] = 'var(--recursica_tokens_font_decorations_none)'
      }
    }

    if (typeof family === 'string' && family.trim()) usedFamilies.add(family)
  })

  return { vars, familiesToLoad: Array.from(usedFamilies) }
}
