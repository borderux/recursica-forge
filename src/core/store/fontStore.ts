import tokensImport from '../../../recursica_tokens.json'
import brandImport from '../../../recursica_brand.json'
import { isJsonObject, type JsonObject, type JsonValue } from '../types/json'
import { objectAt } from '../types/json'

export interface FontEntry {
  id: string // sequence role: e.g. "primary", "secondary"
  family: string // e.g. "Lexend"
  url?: string // e.g. "https://fonts.googleapis.com/css2?..."
  category?: 'sans-serif' | 'serif' | 'monospace' // generic fallback
  slug?: string // token key for the named entry, e.g. "lexend"
}

const STORAGE_KEY = 'recursica_fonts'

/**
 * Convert a font family name to a safe DTCG token key.
 * e.g. "Playwrite NZ Guides" → "playwrite-nz-guides"
 */
export function fontFamilyToSlug(family: string): string {
  return family
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getStoredFonts(): FontEntry[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const fonts = parseStoredFonts(stored)
      if (!fonts) throw new Error('recursica_fonts is not a JSON array')
      // Migration: strip any stale fallback suffixes from family values
      let dirty = false
      fonts.forEach((f) => {
        if (f.family && f.family.includes(',')) {
          f.family = f.family.split(',')[0].trim()
          dirty = true
        }
        // Ensure slug is set
        if (!f.slug) {
          f.slug = fontFamilyToSlug(f.family)
          dirty = true
        }
      })
      if (dirty) localStorage.setItem(STORAGE_KEY, JSON.stringify(fonts))
      return fonts
    }
  } catch (err) {
    console.warn('[fontStore] Failed to read recursica_fonts from localStorage', err)
  }

  // Fallback to recursica_tokens.json defaults
  return getDefaultFonts()
}

function isFontEntry(value: unknown): value is FontEntry {
  return isJsonObject(value) && typeof value.id === 'string' && typeof value.family === 'string'
}

/**
 * Parses a serialized `recursica_fonts` list, keeping the entries that carry an id and a family.
 * Returns undefined when the text is not a JSON array.
 */
export function parseStoredFonts(raw: string): FontEntry[] | undefined {
  const parsed: unknown = JSON.parse(raw)
  return Array.isArray(parsed) ? parsed.filter(isFontEntry) : undefined
}

export function saveStoredFonts(fonts: FontEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fonts))
  } catch (err) {
    console.warn('[fontStore] Failed to save recursica_fonts to localStorage', err)
  }
}

/** The window-level font URL map, created on first use. */
export function getWindowFontUrlMap(): Map<string, string> {
  if (!window.__fontUrlMap) window.__fontUrlMap = new Map<string, string>()
  return window.__fontUrlMap
}

/**
 * Synchronously writes each entry's Google Fonts URL into window.__fontUrlMap so
 * that ensureFontLoaded (fontUtils.ts) can find the URL without a separate module
 * import.  Call this immediately after saveStoredFonts during an import.
 */
export function populateWindowFontUrlMap(fonts: FontEntry[]): void {
  if (typeof window === 'undefined') return
  const map = getWindowFontUrlMap()
  fonts.forEach((f) => {
    if (!f.url || !f.family) return
    const clean = f.family.trim().replace(/^["']|["']$/g, '')
    map.set(clean, f.url)
    map.set(f.family.trim(), f.url)
  })
}

export function clearStoredFonts(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (err) {
    console.warn('[fontStore] Failed to clear recursica_fonts from localStorage', err)
  }
}

const FONT_SEQUENCE = [
  'primary',
  'secondary',
  'tertiary',
  'quaternary',
  'quinary',
  'senary',
  'septenary',
  'octonary',
]

/** First family name in a font stack (`"Lexend", sans-serif` → `Lexend`), unquoted. */
function firstFamily(stack: string): string {
  return stack
    .trim()
    .replace(/^["']|["']$/g, '')
    .split(',')[0]
    .trim()
}

/**
 * Resolves each sequence role (primary, secondary, …) to a font entry. `sequenceGroup` holds the
 * role aliases (`{tokens.font.typefaces.<slug>}`); `typefaces` holds the named entries. A role
 * defined directly on `typefaces` with a literal font stack is the legacy one-tier structure.
 */
function resolveFontSequence(sequenceGroup: JsonObject, typefaces: JsonObject): FontEntry[] {
  const fonts: FontEntry[] = []
  for (const seqKey of FONT_SEQUENCE) {
    const def = objectAt(sequenceGroup, seqKey) ?? objectAt(typefaces, seqKey)
    if (!def) continue

    const rawValue = def.$value
    let slug = ''
    let namedEntry: JsonObject | undefined

    if (typeof rawValue === 'string' && rawValue.startsWith('{')) {
      // Alias referencing a named entry, e.g. {tokens.font.typefaces.lexend}
      const refMatch = rawValue.match(/\{tokens\.font\.typefaces\.([^}]+)\}/)
      if (refMatch) {
        slug = refMatch[1]
        namedEntry = objectAt(typefaces, slug)
      }
    } else {
      // Legacy: value is the font stack directly on the sequence entry
      let family = ''
      if (Array.isArray(rawValue) && rawValue.length > 0) {
        family =
          typeof rawValue[0] === 'string' ? rawValue[0].trim().replace(/^["']|["']$/g, '') : ''
      } else if (typeof rawValue === 'string') {
        family = firstFamily(rawValue)
      }
      if (family) {
        slug = fontFamilyToSlug(family)
        namedEntry = def // legacy: data is on the sequence entry itself
      }
    }

    if (!namedEntry) continue

    // Extract family and generic fallback from named entry's DTCG array $value
    const entryValue = namedEntry.$value
    let family = ''
    let category: FontEntry['category'] | undefined
    if (Array.isArray(entryValue) && entryValue.length > 0) {
      family = typeof entryValue[0] === 'string' ? firstFamily(entryValue[0]) : ''
      const generic = entryValue[1]
      if (generic === 'sans-serif' || generic === 'serif' || generic === 'monospace') {
        category = generic
      }
    } else if (typeof entryValue === 'string') {
      family = firstFamily(entryValue)
    }

    const url = objectAt(namedEntry, '$extensions', 'com.google.fonts')?.url

    if (family) {
      fonts.push({
        id: seqKey,
        family,
        url: typeof url === 'string' ? url : undefined,
        slug: slug || fontFamilyToSlug(family),
        ...(category ? { category } : {}),
      })
    }
  }
  return fonts
}

export function getDefaultFonts(): FontEntry[] {
  try {
    const tokens: JsonValue = tokensImport
    const brand: JsonValue = brandImport
    const fontRoot = objectAt(tokens, 'tokens', 'font') ?? objectAt(tokens, 'font') ?? {}
    const typefaces = objectAt(fontRoot, 'typefaces') ?? objectAt(fontRoot, 'typeface') ?? {}

    // Font level aliases live at brand.fonts (brand.json owns the primary/secondary/tertiary sequencing).
    // Fall back through old locations for backward compat.
    const brandRoot = objectAt(brand, 'brand') ?? objectAt(brand)
    const sequenceGroup =
      objectAt(brandRoot, 'fonts') ??
      objectAt(brandRoot, 'font', 'levels') ??
      objectAt(fontRoot, 'levels') ??
      objectAt(typefaces, 'levels') ??
      {}

    return resolveFontSequence(sequenceGroup, typefaces)
  } catch (err) {
    console.warn('[fontStore] Failed to parse default fonts from recursica_tokens.json', err)
  }

  return []
}

/**
 * Derive the font list from arbitrary imported JSON objects.
 * Same resolution logic as getDefaultFonts() but uses live data instead of
 * the static file imports, so import correctly picks up new typefaces and
 * changed primary/secondary/tertiary assignments.
 *
 * @param tokensData - the imported tokens JSON (with or without wrapper `tokens` key)
 * @param brandData  - the imported brand JSON (with or without wrapper `brand` key)
 */
export function deriveFontsFromJson(
  tokensData: JsonValue | undefined,
  brandData: JsonValue | undefined,
): FontEntry[] {
  try {
    const tokensRoot = objectAt(tokensData, 'tokens') ?? objectAt(tokensData)
    const fontRoot = objectAt(tokensRoot, 'font') ?? {}
    const typefaces = objectAt(fontRoot, 'typefaces') ?? objectAt(fontRoot, 'typeface') ?? {}

    const brandRoot = objectAt(brandData, 'brand') ?? objectAt(brandData)
    const sequenceGroup =
      objectAt(brandRoot, 'fonts') ??
      objectAt(brandRoot, 'font', 'levels') ??
      objectAt(fontRoot, 'levels') ??
      {}

    return resolveFontSequence(sequenceGroup, typefaces)
  } catch (err) {
    console.warn('[fontStore] Failed to derive fonts from imported JSON', err)
  }

  return []
}
