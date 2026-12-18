/**
 * Utility functions for handling custom fonts
 */
import { getStoredFonts, getWindowFontUrlMap } from '../../core/store/fontStore'
import {
  getJsonPath,
  isJsonObject,
  objectAt,
  parseJson,
  type JsonValue,
} from '../../core/types/json'
import { fontRootOf, typefacesOf } from '../tokens/font/fontTokenRoot'
import { readableCssRules } from '../../core/css/readableCssRules'
import { reportError } from '../../core/errors/errorReporter'

/**
 * Cache mapping user-friendly font names to actual CSS font-family names
 * Updated when fonts are loaded from Google Fonts, npm, or git
 */
const fontFamilyNameCache = new Map<string, string>()

/**
 * Map of font names to their Google Fonts URLs from token extensions
 * Used to load fonts with the exact URL specified in recursica_tokens.json
 */
const fontUrlMap = new Map<string, string>()

/**
 * Cleans up a Google Fonts URL pasted by a user who copied more than the bare URL — most
 * commonly the whole `@import url('...');` declaration from Google Fonts' "Embed" panel, or
 * just the trailing `');` left over after selecting from `https:` to the end of that line.
 * `new URL()` happily accepts that trailing punctuation (', ), ; are all legal URL characters),
 * so without this it survives into the parsed query string and comes back out corrupted —
 * `encodeURIComponent` re-escapes the `;` to `%3B` but leaves `'` and `)` bare, producing
 * `...&display=swap')%3B`. Handles both that already-corrupted (percent-encoded) form and the
 * raw pasted form, so this one function covers both preventing new corruption and repairing
 * data corrupted before the fix (see `repairCorruptedGoogleFontsUrls`).
 * @param input - Raw text pasted into a Google Fonts URL field, or a previously-stored URL
 * @returns The bare URL with any CSS `@import url(...)` wrapper and trailing quote/paren/semicolon debris removed
 */
export function sanitizeGoogleFontsUrl(input: string): string {
  let url = input.trim()
  url = url.replace(/^@import\s+/i, '').replace(/^url\(\s*/i, '')
  url = url.replace(/^['"]/, '').replace(/(?:['")\s;]|%27|%29|%3[Bb])+$/, '')
  return url
}

/**
 * Ensures preconnect links for Google Fonts are in the document
 * Should be called before loading any Google Fonts
 */
export function ensureGoogleFontsPreconnect(): void {
  // Check if preconnect links already exist
  const existingPreconnect1 = document.querySelector(
    'link[rel="preconnect"][href="https://fonts.googleapis.com"]',
  )
  const existingPreconnect2 = document.querySelector(
    'link[rel="preconnect"][href="https://fonts.gstatic.com"]',
  )

  if (!existingPreconnect1) {
    const preconnect1 = document.createElement('link')
    preconnect1.rel = 'preconnect'
    preconnect1.href = 'https://fonts.googleapis.com'
    document.head.appendChild(preconnect1)
  }

  if (!existingPreconnect2) {
    const preconnect2 = document.createElement('link')
    preconnect2.rel = 'preconnect'
    preconnect2.href = 'https://fonts.gstatic.com'
    preconnect2.crossOrigin = 'anonymous'
    document.head.appendChild(preconnect2)
  }
}

/**
 * Gets the cached actual font-family name for a font
 * @param fontName - The user-friendly font name
 * @returns The actual font-family name to use in CSS, or the original name if not cached
 */
export function getCachedFontFamilyName(fontName: string): string {
  if (!fontName || !fontName.trim()) return fontName
  const trimmed = fontName.trim()
  const cached = fontFamilyNameCache.get(trimmed)
  if (cached) return cached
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

/**
 * Extracts the actual font-family name from loaded CSS
 * Parses @font-face rules to find the font-family value
 * @param fontName - The user-friendly font name (e.g., "Poppins")
 * @returns The actual font-family name from CSS, or the original name if not found
 */
function extractFontFamilyFromCSS(fontName: string): string {
  // Check all stylesheets for @font-face rules matching this font
  for (const sheet of Array.from(document.styleSheets)) {
    const rules = readableCssRules(sheet)
    if (!rules) continue
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSFontFaceRule) {
        const fontFamily = rule.style.fontFamily
        if (!fontFamily) continue

        // Google Fonts uses names like "gf_Poppins variant6" or similar patterns
        // npm/git fonts may use the font name directly or with variations
        // Check if this rule is related to our font name
        const normalizedRuleName = fontFamily.toLowerCase().replace(/\s+/g, '')
        const fontNameLower = fontName.toLowerCase()
        const fontNameNoSpaces = fontNameLower.replace(/\s+/g, '')

        // Match if:
        // 1. The font-family contains our font name (normalized)
        // 2. Google Fonts pattern (gf_ prefix)
        // 3. Exact match (for npm/git fonts that use the exact name)
        if (
          normalizedRuleName.includes(fontNameNoSpaces) ||
          normalizedRuleName === fontNameNoSpaces ||
          (fontFamily.includes('gf_') &&
            normalizedRuleName.includes(fontNameNoSpaces.replace(/\s+/g, '_'))) ||
          fontFamily.toLowerCase() === fontNameLower
        ) {
          // Return the exact font-family value from the @font-face rule
          // This includes the full value like "gf_Poppins variant6", Tofu
          // Remove outer quotes if present, but preserve the internal structure
          let result = fontFamily.trim()
          // If it starts and ends with quotes, remove them (we'll add them back if needed)
          if (
            (result.startsWith('"') && result.endsWith('"')) ||
            (result.startsWith("'") && result.endsWith("'"))
          ) {
            result = result.slice(1, -1)
          }
          // Return the full font-family value as it appears in the @font-face rule
          return result
        }
      }
    }
  }

  // Fallback: return the original name with quotes if it contains spaces
  return fontName.includes(' ') ? `"${fontName}"` : fontName
}

/**
 * Gets the actual font-family name for a font, checking loaded CSS
 * Updates the cache with the found name
 * @param fontName - The user-friendly font name
 * @returns Promise that resolves with the actual font-family name to use in CSS
 */
export async function getActualFontFamilyName(fontName: string): Promise<string> {
  if (!fontName || !fontName.trim()) return fontName

  const trimmedName = fontName.trim()

  // Check cache first
  if (fontFamilyNameCache.has(trimmedName)) {
    return fontFamilyNameCache.get(trimmedName)!
  }

  // Wait a bit for CSS to load if it was just added
  await new Promise((resolve) => setTimeout(resolve, 200))

  // Try to extract from CSS
  const actualName = extractFontFamilyFromCSS(trimmedName)

  // Cache the result if we found a Google Fonts format (gf_ prefix)
  if (actualName !== trimmedName && actualName.includes('gf_')) {
    fontFamilyNameCache.set(trimmedName, actualName)
    return actualName
  }

  // If we found the font but it's not in Google Fonts format, check if it's from Google Fonts CSS API
  if (actualName === trimmedName || actualName.toLowerCase() === trimmedName.toLowerCase()) {
    // Check if this font was loaded from Google Fonts by looking for the stylesheet link
    // Try multiple encodings: URL encoded (%20), plus sign (+), and spaces
    const encodedName = encodeURIComponent(trimmedName)
    const plusEncodedName = trimmedName.replace(/\s+/g, '+')
    const spaceEncodedName = trimmedName.replace(/\s+/g, ' ')
    const linkId = `gf-${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

    // Check for link with any of these encodings or by ID
    const googleFontsLink =
      document.querySelector(
        `link[href*="fonts.googleapis.com/css2"][href*="${encodedName}"], ` +
          `link[href*="fonts.googleapis.com/css2"][href*="${plusEncodedName}"], ` +
          `link[href*="fonts.googleapis.com/css2"][href*="${spaceEncodedName}"]`,
      ) || document.getElementById(linkId)

    if (googleFontsLink) {
      // Try to extract the actual font-family name from the loaded stylesheet
      // This ensures we use the exact name from the @font-face rule
      let fontNameToUse = trimmedName
      // Wait a bit for stylesheet to be fully parsed
      await new Promise((resolve) => setTimeout(resolve, 100))
      const extracted = extractFontFamilyFromCSS(trimmedName)
      if (extracted && extracted !== trimmedName && !extracted.includes('gf_')) {
        // Use the extracted name if it's different and not a Google Fonts internal name
        fontNameToUse =
          extracted
            .replace(/^["']|["']$/g, '')
            .split(',')[0]
            .trim() || trimmedName
      }

      // Use simple format: just the font name with quotes if needed
      const googleFontsFormat = fontNameToUse.includes(' ') ? `"${fontNameToUse}"` : fontNameToUse
      fontFamilyNameCache.set(trimmedName, googleFontsFormat)
      if (fontNameToUse !== trimmedName) {
        fontFamilyNameCache.set(fontNameToUse, googleFontsFormat)
      }
      return googleFontsFormat
    }
  }

  // For fonts with spaces, wrap in quotes
  const finalName = trimmedName.includes(' ') ? `"${trimmedName}"` : trimmedName
  fontFamilyNameCache.set(trimmedName, finalName)
  return finalName
}

/**
 * Adds a font's stylesheet once and waits for it, then caches the font-family name its
 * @font-face rules declare. A stylesheet that fails to load rejects naming its URL; its link stays,
 * so later calls do not report the same failure again.
 */
async function loadFontStylesheet(fontName: string, linkId: string, cssUrl: string): Promise<void> {
  const existing = document.getElementById(linkId)
  if (existing instanceof HTMLLinkElement) {
    existing.href = cssUrl
  } else {
    const link = document.createElement('link')
    link.id = linkId
    link.rel = 'stylesheet'
    link.href = cssUrl
    await new Promise<void>((resolve, reject) => {
      link.onload = () => resolve()
      link.onerror = () => {
        reject(new Error(`Could not load the stylesheet for "${fontName}" from ${cssUrl}`))
      }
      document.head.appendChild(link)
    })
  }
  // Give the browser a moment to parse the stylesheet's rules
  await new Promise((resolve) => setTimeout(resolve, 100))
  await getActualFontFamilyName(fontName)
}

/**
 * Loads a font from an npm package using unpkg.com CDN
 * @param fontName - The name of the font family
 * @param npmPackage - The npm package name (e.g., @fontsource/inter)
 * @returns Promise that resolves with the font family name
 */
export async function loadFontFromNpm(fontName: string, npmPackage: string): Promise<string> {
  // Most font packages expose a CSS file at the root
  const cssUrl = `https://unpkg.com/${npmPackage}@latest/index.css`
  const linkId = `npm-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`
  await loadFontStylesheet(fontName, linkId, cssUrl)
  return fontName
}

/**
 * Loads a font from a git repository using jsdelivr.com CDN
 * @param fontName - The name of the font family
 * @param repoUrl - The git repository URL (e.g., https://github.com/user/repo)
 * @param fontPath - Path to font files in the repo (default: fonts)
 * @returns Promise that resolves with the font family name
 */
export async function loadFontFromGit(
  fontName: string,
  repoUrl: string,
  fontPath: string = 'fonts',
): Promise<string> {
  // Supports: https://github.com/user/repo or https://gitlab.com/user/repo
  const urlMatch = repoUrl.match(/https?:\/\/(?:www\.)?(github|gitlab)\.com\/([\w.-]+)\/([\w.-]+)/)
  if (!urlMatch) {
    throw new Error(`Not a GitHub or GitLab repository URL: ${repoUrl}`)
  }
  const [, platform, user, repo] = urlMatch

  // jsdelivr.com serves GitHub (gh) and GitLab (gl) repositories
  const cdnUrl =
    platform === 'github'
      ? `https://cdn.jsdelivr.net/gh/${user}/${repo}@latest/${fontPath}`
      : `https://cdn.jsdelivr.net/gl/${user}/${repo}@latest/${fontPath}`
  const linkId = `git-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`
  await loadFontStylesheet(fontName, linkId, `${cdnUrl}/fonts.css`)
  return fontName
}

/**
 * Creates a @font-face CSS rule from a font file and adds it to the document
 * @param fontName - The name of the font family
 * @param fontFile - The font file to use
 * @returns The font family name to use in CSS
 */
export function createFontFaceFromFile(fontName: string, fontFile: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const fontData = e.target?.result as ArrayBuffer
      if (!fontData) {
        reject(new Error('Failed to read font file'))
        return
      }

      // Convert ArrayBuffer to base64
      const base64 = btoa(
        new Uint8Array(fontData).reduce((data, byte) => data + String.fromCharCode(byte), ''),
      )

      // Determine font format from file extension
      const fileName = fontFile.name.toLowerCase()
      let format = 'truetype' // default
      if (fileName.endsWith('.woff')) format = 'woff'
      else if (fileName.endsWith('.woff2')) format = 'woff2'
      else if (fileName.endsWith('.otf')) format = 'opentype'
      else if (fileName.endsWith('.eot')) format = 'embedded-opentype'

      // Create @font-face rule
      const fontFaceId = `custom-font-${fontName.replace(/\s+/g, '-').toLowerCase()}`
      const fontFaceRule = `
@font-face {
  font-family: '${fontName}';
  src: url(data:font/${format};base64,${base64}) format('${format}');
  font-display: swap;
}`

      // Remove existing @font-face for this font if it exists
      const existingStyle = document.getElementById(fontFaceId)
      if (existingStyle) {
        existingStyle.remove()
      }

      // Add new @font-face rule
      const style = document.createElement('style')
      style.id = fontFaceId
      style.textContent = fontFaceRule
      document.head.appendChild(style)

      resolve(fontName)
    }

    reader.onerror = () => {
      reject(new Error('Failed to read font file'))
    }

    reader.readAsArrayBuffer(fontFile)
  })
}

type StoredCustomFont = {
  name: string
  fileName?: string
  source?: { type: 'npm' | 'git'; url: string }
  addedAt: number
}

const CUSTOM_FONTS_KEY = 'recursica_custom_fonts'

function isStoredCustomFont(value: JsonValue): value is StoredCustomFont {
  if (!isJsonObject(value)) return false
  const { name, fileName, source, addedAt } = value
  if (typeof name !== 'string' || typeof addedAt !== 'number') return false
  if (fileName !== undefined && typeof fileName !== 'string') return false
  if (source === undefined) return true
  return (
    isJsonObject(source) &&
    (source.type === 'npm' || source.type === 'git') &&
    typeof source.url === 'string'
  )
}

/**
 * Stores custom font information in localStorage
 */
export function storeCustomFont(
  fontName: string,
  fontFile?: File,
  fontSource?: { type: 'npm' | 'git'; url: string },
): void {
  const fontData: StoredCustomFont = {
    name: fontName,
    fileName: fontFile?.name,
    source: fontSource,
    addedAt: Date.now(),
  }
  const customFonts = getStoredCustomFonts().filter((f) => f.name !== fontName)
  localStorage.setItem(CUSTOM_FONTS_KEY, JSON.stringify([...customFonts, fontData]))
}

/**
 * Gets all stored custom fonts. Throws if the stored list is not a list of custom fonts.
 */
export function getStoredCustomFonts(): StoredCustomFont[] {
  const parsed = parseJson(localStorage.getItem(CUSTOM_FONTS_KEY) ?? '[]')
  if (!Array.isArray(parsed) || !parsed.every(isStoredCustomFont)) {
    throw new Error(`${CUSTOM_FONTS_KEY} in localStorage is not a list of custom fonts`)
  }
  return parsed
}

/**
 * Loads a custom font from its npm package or git repository.
 */
function loadCustomFontSource(
  fontName: string,
  source: NonNullable<StoredCustomFont['source']>,
): Promise<string> {
  if (source.type === 'npm') return loadFontFromNpm(fontName, source.url)
  const [repoUrl, fontPath] = source.url.split('#')
  return loadFontFromGit(fontName, repoUrl, fontPath || 'fonts')
}

/**
 * Loads all stored custom fonts (including npm/git sources) and caches the font-family names
 * their @font-face rules declare. A font that fails is reported and the rest still load.
 */
export async function loadStoredCustomFonts(): Promise<void> {
  for (const font of getStoredCustomFonts()) {
    try {
      if (font.source) {
        await loadCustomFontSource(font.name, font.source)
      } else {
        // File-based fonts are already loaded via @font-face rules
        await new Promise((resolve) => setTimeout(resolve, 100))
        await getActualFontFamilyName(font.name)
      }
    } catch (error) {
      reportError(`Loading custom font "${font.name}"`, error)
    }
  }
}

/**
 * Loads a font by name: a stored custom font from its npm or git source, anything else from
 * Google Fonts (or the URL the font's token names). Rejects when the stylesheet fails to load.
 * @param fontName - The font family name to load
 */
export async function ensureFontLoaded(fontName: string, fontUrl?: string): Promise<void> {
  if (!fontName || !fontName.trim()) {
    return
  }

  const trimmedName = fontName.trim()

  const customFont = getStoredCustomFonts().find((f) => f.name === trimmedName)
  if (customFont?.source) {
    await loadCustomFontSource(trimmedName, customFont.source)
    return
  }

  ensureGoogleFontsPreconnect()

  const cleanName = trimmedName.replace(/^["']|["']$/g, '')
  const id = `gf-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  // A URL from the font's token extensions, passed in or recorded by populateFontUrlMapFromTokens
  const windowMap = window.__fontUrlMap
  const customUrl =
    fontUrl ||
    fontUrlMap.get(cleanName) ||
    fontUrlMap.get(trimmedName) ||
    windowMap?.get(cleanName) ||
    windowMap?.get(trimmedName)
  const href =
    customUrl ||
    `https://fonts.googleapis.com/css2?family=${encodeURIComponent(cleanName).replace(/%20/g, '+')}:wght@100..900&display=swap`

  const existingLink = document.getElementById(id)
  if (existingLink instanceof HTMLLinkElement) {
    if (existingLink.getAttribute('href') !== href) {
      existingLink.href = href
    }
    return
  }

  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = href
  await new Promise<void>((resolve, reject) => {
    link.onload = () => resolve()
    // A failed link stays, so the recompute that runs on every change does not report it again
    link.onerror = () => {
      reject(new Error(`Could not load font "${cleanName}" from ${href}`))
    }
    document.head.appendChild(link)
  })
}

/**
 * Populates fontUrlMap synchronously from tokens (for use in constructor)
 * This ensures fontUrlMap is populated before recomputeAndApplyAll tries to load fonts
 * This function can be called synchronously and will populate the map immediately
 */
export function populateFontUrlMapFromTokens(tokens: JsonValue): void {
  const typefaces = typefacesOf(fontRootOf(tokens))

  Object.values(typefaces).forEach((rec) => {
    // Handle array values (e.g., ["Lexend", "sans-serif"]) - take first element
    let val = ''
    const rawValue = objectAt(rec)?.$value
    if (Array.isArray(rawValue) && rawValue.length > 0) {
      val = typeof rawValue[0] === 'string' ? rawValue[0].trim() : ''
    } else if (typeof rawValue === 'string') {
      val = rawValue.trim()
    }

    if (val) {
      const cleanVal = val.replace(/^["']|["']$/g, '')
      // com.google.fonts is a single key, not nested properties
      const url = getJsonPath(rec, ['$extensions', 'com.google.fonts', 'url'])
      if (url && typeof url === 'string' && url.includes('fonts.googleapis.com')) {
        // Store the URL mapping for this font name (use clean value for consistent lookup)
        fontUrlMap.set(cleanVal, url)
        const urlMap = getWindowFontUrlMap()
        urlMap.set(cleanVal, url)
        if (val !== cleanVal) {
          fontUrlMap.set(val, url)
          urlMap.set(val, url)
        }
      }
    }
  })
}

/**
 * Directly sets a font URL in the fontUrlMap
 * Useful when adding a new font and we need to ensure the URL is available immediately
 */
export function setFontUrl(fontName: string, url: string): void {
  if (!fontName || !url) return

  const cleanName = fontName.trim().replace(/^["']|["']$/g, '')
  const urlMap = getWindowFontUrlMap()
  fontUrlMap.set(cleanName, url)
  urlMap.set(cleanName, url)
  if (fontName.trim() !== cleanName) {
    fontUrlMap.set(fontName.trim(), url)
    urlMap.set(fontName.trim(), url)
  }
}

/**
 * Records the font store's URLs, then starts loading each font. Each font that fails to load is
 * reported on its own; the others carry on.
 */
export function loadFontsFromStore(): void {
  const fonts = getStoredFonts()
  fontUrlMap.clear()
  const urlMap = getWindowFontUrlMap()

  fonts.forEach((font) => {
    const cleanVal = font.family.replace(/^["']|["']$/g, '')
    if (font.url) {
      fontUrlMap.set(cleanVal, font.url)
      fontUrlMap.set(font.family, font.url)
      urlMap.set(cleanVal, font.url)
      urlMap.set(font.family, font.url)

      const fontFormat = cleanVal.includes(' ') ? `"${cleanVal}"` : cleanVal
      if (!fontFamilyNameCache.has(cleanVal)) {
        fontFamilyNameCache.set(cleanVal, fontFormat)
      }
    }
  })

  fonts.forEach((font) => {
    const cleanName = font.family.trim()
    if (!cleanName) return
    ensureFontLoaded(cleanName, font.url).catch((error: unknown) => {
      reportError(`Loading font "${cleanName}"`, error)
    })
  })
}

/**
 * Removes all custom fonts and their @font-face rules
 */
export function clearCustomFonts(): void {
  getStoredCustomFonts().forEach((font) => {
    const fontFaceId = `custom-font-${font.name.replace(/\s+/g, '-').toLowerCase()}`
    document.getElementById(fontFaceId)?.remove()
  })
  localStorage.removeItem(CUSTOM_FONTS_KEY)
}
