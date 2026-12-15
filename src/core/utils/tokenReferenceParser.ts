/**
 * Centralized Token Reference Parser
 *
 * Handles parsing of token references from recursica_brand.json and recursica_ui-kit.json
 * Supports multiple formats:
 * - {tokens.color.family.level}
 * - {brand.palettes...} (theme-agnostic, uses current mode from context)
 * - {brand.layers...} (theme-agnostic, uses current mode from context)
 * - {ui-kit...}
 *
 * All brand references are theme-agnostic and use the current mode from context.
 * Theme should never be specified in the reference itself.
 *
 * This utility centralizes all token reference parsing logic to ensure
 * consistency and make structural changes easier to manage.
 */

import type { JsonLike } from '../resolvers/tokens'
import type { TokenIndex } from '../resolvers/tokens'
import { isJsonObject, type JsonValue } from '../types/json'
import {
  brandTypography,
  brandDimensions,
  layerProperty,
  layerElement,
  paletteCore,
  palette as paletteVar,
  textEmphasis as textEmphasisVar,
  state as stateVar,
  elevation as elevationVar,
} from '../css/cssVarBuilder'

export type ParsedTokenReference = {
  type: 'token' | 'brand' | 'ui-kit' | 'unknown'
  path: string[]
  mode?: 'light' | 'dark'
  resolvedPath?: string // Normalized path after processing
}

export type TokenReferenceContext = {
  currentMode?: 'light' | 'dark'
  tokenIndex?: TokenIndex
  theme?: JsonLike
  uikit?: JsonLike
}

/**
 * Extracts the inner content from a brace reference
 * Handles $value wrappers and normalizes whitespace
 */
export function extractBraceContent(value: unknown): string | null {
  // Handle $value wrapper
  const raw = isJsonObject(value) && '$value' in value ? value.$value : value

  if (typeof raw !== 'string') return null

  const trimmed = raw.trim()
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    return null
  }

  let inner = trimmed.slice(1, -1).trim()

  // Normalize spaces to dots and clean up the reference
  // Handle cases like "{brand modes light palettes neutral.100. color tone}"
  // → "{brand.modes.light.palettes.neutral.100.color.tone}"
  // Also handle spaces around dots: "{ui-kit .0 . globals}" → "{ui-kit.0.globals}"
  inner = inner
    .replace(/\s*\.\s*/g, '.') // Remove spaces around dots first
    .replace(/\s+/g, '.') // Replace remaining spaces with dots
    .replace(/\.+/g, '.') // Collapse multiple dots to single dot
    .replace(/^\.|\.$/g, '') // Remove leading/trailing dots

  return inner || null
}

/**
 * Parses a token reference into its components
 */
export function parseTokenReference(
  value: unknown,
  context?: TokenReferenceContext,
): ParsedTokenReference | null {
  const inner = extractBraceContent(value)
  if (!inner) return null

  const currentMode = context?.currentMode || 'light'

  // Token references: {tokens.color.family.level} or {token.color.family.level}
  if (/^(tokens?|token)\./i.test(inner)) {
    const path = inner
      .replace(/^(tokens?|token)\./i, '')
      .split('.')
      .filter(Boolean)
    return {
      type: 'token',
      path,
      resolvedPath: path.join('/'),
    }
  }

  // UIKit references: {ui-kit.*} or {ui-kit.*}
  if (/^ui-kit\./i.test(inner)) {
    const path = inner
      .replace(/^ui-kit\./i, '')
      .split('.')
      .filter(Boolean)
    return {
      type: 'ui-kit',
      path,
      resolvedPath: inner,
    }
  }

  // Brand references
  if (/^brand\./i.test(inner) || /^theme\./i.test(inner)) {
    // Normalize "theme" to "brand"
    let normalized = inner.replace(/^theme\./i, 'brand.')

    // Remove any theme specification from the reference
    // Strip out: brand.modes.light.*, brand.modes.dark.*, brand.light.*, brand.dark.*
    // All references should be theme-agnostic and use current mode from context
    normalized = normalized
      .replace(/^brand\.modes\.(?:light|dark)\./i, 'brand.')
      .replace(/^brand\.(?:light|dark)\./i, 'brand.')

    const parts = normalized.split('.').filter(Boolean)

    // Extract path parts (skip "brand" prefix)
    const pathParts =
      parts.length > 0 && parts[0].toLowerCase() === 'brand' ? parts.slice(1) : parts

    // Build resolved path with current mode for internal use
    const resolvedPath =
      pathParts.length > 0
        ? `brand.modes.${currentMode}.${pathParts.join('.')}`
        : `brand.modes.${currentMode}`

    return {
      type: 'brand',
      path: pathParts,
      mode: currentMode,
      resolvedPath,
    }
  }

  return {
    type: 'unknown',
    path: inner.split('.').filter(Boolean),
    resolvedPath: inner,
  }
}

/**
 * Resolves a token reference to a CSS variable name
 * This is the main function that should be used throughout the codebase
 */
export function resolveTokenReferenceToCssVar(
  value: unknown,
  context: TokenReferenceContext,
): string | null {
  const parsed = parseTokenReference(value, context)
  if (!parsed) return null

  const mode = parsed.mode || context.currentMode || 'light'

  // Token references → CSS token variables
  if (parsed.type === 'token') {
    const path = parsed.resolvedPath || parsed.path.join('/')
    const segments = path.split('/')

    // brand.* references live in the brand JSON → --recursica_brand_* CSS vars
    if (segments[0] === 'brand') {
      return `var(--recursica_brand_${segments.slice(1).join('_')})`
    }

    // Normalize singular category names to plural to match JSON structure
    const singularToPlural: Record<string, string> = {
      size: 'sizes',
      opacity: 'opacities',
    }
    if (segments.length >= 1 && singularToPlural[segments[0]]) {
      segments[0] = singularToPlural[segments[0]]
    }
    return `var(--recursica_tokens_${segments.join('_')})`
  }

  // UIKit references → CSS UIKit variables
  if (parsed.type === 'ui-kit') {
    // Handle UIKit self-references:
    // - {ui-kit.0.globals.form.*} (with mode number)
    // - {ui-kit.components.chip.properties.*} (without mode number)
    // Normalize "ui-kit0" → "ui-kit.0" and ensure proper dot separation
    let normalized = parsed.resolvedPath || parsed.path.join('.')
    normalized = normalized
      .replace(/^ui-kit(\d+)/i, 'ui-kit.$1') // Fix "ui-kit0" → "ui-kit.0"
      .replace(/\.+/g, '.') // Collapse multiple dots
      .replace(/^\.|\.$/g, '') // Remove leading/trailing dots

    const parts = normalized.split('.').filter(Boolean)
    if (parts.length < 2) return null

    // Determine if there's a mode number after "ui-kit"
    // If second part is a number (0 or 3), skip it; otherwise keep all parts after "ui-kit"
    let uikitPath: string
    if (parts.length >= 2 && /^[03]$/.test(parts[1])) {
      // Has mode number: {ui-kit.0.globals.form.*}
      // Skip "ui-kit" and mode number, use the rest
      uikitPath = parts.slice(2).join('.')
    } else {
      // No mode number: {ui-kit.components.chip.*}
      // Skip only "ui-kit", keep the rest (including "components")
      uikitPath = parts.slice(1).join('.')
    }

    if (!uikitPath) return null

    // Check if this is a globals reference (needs mode prefix)
    // Both globals and component references need mode prefix to match toCssVarName behavior
    // Globals references like {ui-kit.globals.form.*} → --recursica_ui-kit_modes_light_globals_form_...
    // Component references like {ui-kit.components.chip.*} → --recursica_ui-kit_modes_light_components_chip_...
    const isGlobalsRef = uikitPath.startsWith('globals.')
    const isComponentRef = uikitPath.startsWith('components.')

    // Generate CSS var name by joining with underscores (escape underscores in segments)
    const pathParts = uikitPath.split('.').filter(Boolean)
    const escapedParts = pathParts.map((seg) => seg.replace(/_/g, '__'))

    // For both globals and component references, include mode prefix to match toCssVarName behavior
    // This ensures references like {ui-kit.globals.form.field.colors.disabled}
    // resolve to --recursica_ui-kit_modes_light_globals_form_field_colors_disabled
    // And {ui-kit.components.chip.properties.colors.error.text-color}
    // resolves to --recursica_ui-kit_modes_light_components_chip_properties_colors_error_text-color
    let cssVarName: string
    if ((isGlobalsRef || isComponentRef) && mode) {
      cssVarName = `--recursica_ui-kit_modes_${mode}_${escapedParts.join('_')}`
    } else {
      cssVarName = `--recursica_ui-kit_${escapedParts.join('_')}`
    }

    return `var(${cssVarName})`
  }

  // Brand references → CSS brand variables
  if (parsed.type === 'brand') {
    const pathParts = parsed.path

    // Brand-level references (no mode): {brand.dimensions.*}, {brand.typography.*}, {brand.states.*}, {brand.text-emphasis.*}
    if (pathParts.length > 0) {
      const firstPart = pathParts[0].toLowerCase()

      if (firstPart === 'dimensions' || firstPart === 'dimension') {
        const dimSegments = pathParts.slice(1)
        return `var(${brandDimensions(...dimSegments)})`
      }

      if (firstPart === 'states' || firstPart === 'state') {
        // States are theme-specific but referenced without theme in JSON
        const stateParts = pathParts.slice(1)
        return `var(${stateVar(mode, ...stateParts)})`
      }

      if (firstPart === 'text-emphasis' || firstPart === 'textemphasis') {
        // Text-emphasis is theme-specific but referenced without theme in JSON
        const level = pathParts[1] || ''
        return `var(${textEmphasisVar(mode, level)})`
      }

      if (firstPart === 'fonts' || firstPart === 'font') {
        // {brand.fonts.primary} → var(--recursica_brand_fonts_primary)
        // brand.fonts are the sequence-level font aliases owned by brand.json
        const fontLevel = pathParts[1] || ''
        if (fontLevel) {
          return `var(--recursica_brand_fonts_${fontLevel})`
        }
        return null
      }

      if (firstPart === 'typography') {
        // Typography CSS variables naming pattern (from typography.ts):
        // - font-size -> --recursica_brand_typography_{style}-font-size
        // - font-family -> --recursica_brand_typography_{style}-font-family
        // - font-weight -> --recursica_brand_typography_{style}-font-weight
        // - line-height -> --recursica_brand_typography_{style}-line-height (NO "font-" prefix!)
        // - letter-spacing -> --recursica_brand_typography_{style}-font-letter-spacing
        const remainingParts = pathParts.slice(1)
        if (remainingParts.length >= 2) {
          const styleName = remainingParts[0] // e.g., "body-small"
          let property = remainingParts.slice(1).join('-') // e.g., "font-size" or "line-height"

          // Normalize common aliases to standard CSS property names
          if (property === 'textCase' || property === 'text-case') property = 'text-transform'
          if (property === 'textDecoration') property = 'text-decoration'
          if (property === 'fontFamily') property = 'font-family'
          if (property === 'fontSize') property = 'font-size'
          if (property === 'fontWeight') property = 'font-weight'
          if (property === 'letterSpacing') property = 'letter-spacing'
          if (property === 'lineHeight') property = 'line-height'
          if (property === 'fontStyle') property = 'font-style'

          // Special case: line-height, text-transform, text-decoration do NOT get "font-" prefix
          const noPrefixProperties = ['line-height', 'text-transform', 'text-decoration']
          if (noPrefixProperties.includes(property)) {
            return `var(${brandTypography(styleName, property)})`
          }

          // Properties that already start with "font-" use as-is
          if (property.startsWith('font-')) {
            return `var(${brandTypography(styleName, property)})`
          }

          // Other properties (like letter-spacing) get "font-" prefix
          return `var(${brandTypography(styleName, `font-${property}`)})`
        } else if (remainingParts.length === 1) {
          // Only style name provided (e.g., {brand.typography.caption})
          // Resolve to font-size CSS variable so style name can be extracted
          const styleName = remainingParts[0]
          return `var(${brandTypography(styleName, 'font-size')})`
        } else {
          // Fallback: join all parts
          const typoPath = remainingParts.join('-')
          return `var(--recursica_brand_typography_${typoPath})`
        }
      }
    }

    // Layer references: layers.layer-0.properties.surface or layers.layer-0.property.surface or layers.0.property.surface
    // Support both "property" (singular) and "properties" (plural)
    const layerMatch = /^layers?\.(?:layer-)?(\d+)\.properties?\.(.+)$/i.exec(pathParts.join('.'))
    if (layerMatch) {
      const layerNum = layerMatch[1]
      const prop = layerMatch[2].replace(/\./g, '-')
      return `var(${layerProperty(mode, layerNum, prop)})`
    }

    // Layer element references: layers.layer-0.elements.text.color
    // Special handling for text.emphasis.low/high → brand-level text emphasis
    const layerElementEmphasisMatch =
      /^layers?\.(?:layer-)?(\d+)\.elements?\.text\.emphasis\.(low|high)$/i.exec(
        pathParts.join('.'),
      )
    if (layerElementEmphasisMatch) {
      const [, , emphasis] = layerElementEmphasisMatch
      // Text emphasis is stored at brand level, not layer-specific
      return `var(${textEmphasisVar(mode, emphasis.toLowerCase())})`
    }

    const layerElementMatch = /^layers?\.(?:layer-)?(\d+)\.elements?\.(.+)$/i.exec(
      pathParts.join('.'),
    )
    if (layerElementMatch) {
      const layerNum = layerElementMatch[1]
      let elementPath = layerElementMatch[2].replace(/\./g, '-')

      // Special handling: element.interactive → element-interactive-color
      if (elementPath === 'interactive') {
        elementPath = 'interactive-color'
      }

      return `var(${layerElement(mode, layerNum, elementPath)})`
    }

    // Palette core-colors references with state: palettes.core-colors.interactive.default.tone
    // Also handle normalized form: palettes.core.interactive.default.tone (stale refs)
    const paletteCoreColorsStateMatch =
      /^palettes?\.core(?:-colors)?\.([a-z0-9-]+)\.([a-z0-9-]+)\.(tone|on-tone)$/i.exec(
        pathParts.join('.'),
      )
    if (paletteCoreColorsStateMatch) {
      const [, coreColor, coreState, type] = paletteCoreColorsStateMatch
      return `var(${paletteCore(mode, coreColor, coreState, type)})`
    }

    // Palette core-colors references with property: palettes.core-colors.success.tone, etc.
    // Also handle normalized form: palettes.core.success.tone (stale refs)
    const paletteCoreColorsPropertyMatch =
      /^palettes?\.core(?:-colors)?\.([a-z0-9-]+)\.(tone|on-tone|interactive)$/i.exec(
        pathParts.join('.'),
      )
    if (paletteCoreColorsPropertyMatch) {
      const [, coreColor, property] = paletteCoreColorsPropertyMatch
      return `var(${paletteCore(mode, coreColor, property)})`
    }

    // Palette core-colors references: palettes.core-colors.alert
    // Also handle normalized form: palettes.core.alert (stale refs)
    const paletteCoreColorsMatch =
      /^palettes?\.core(?:-colors)?\.(alert|warning|success|interactive|high-contrast|low-contrast)$/i.exec(
        pathParts.join('.'),
      )
    if (paletteCoreColorsMatch) {
      const [, coreColor] = paletteCoreColorsMatch
      return `var(${paletteCore(mode, coreColor)})`
    }

    // Palette references with full path: palettes.neutral.100.color.tone or palettes.neutral.default.color.tone
    const paletteFlexMatch = /^palettes?\.([a-z0-9-]+)\.([a-z0-9-]+)\.color\.(tone|on-tone)$/i.exec(
      pathParts.join('.'),
    )
    if (paletteFlexMatch) {
      const [, paletteKey, level, type] = paletteFlexMatch
      const cssLevel = level === 'default' ? 'primary' : level
      return `var(--recursica_brand_modes_${mode}_palettes_${paletteKey}_${cssLevel}_color_${type})`
    }

    // Palette references: palettes.neutral.100.tone (legacy format without .color.)
    const paletteMatch = /^palettes?\.([a-z0-9-]+)\.(\d+|default|primary)\.(tone|on-tone)$/i.exec(
      pathParts.join('.'),
    )
    if (paletteMatch) {
      const [, paletteKey, level, type] = paletteMatch
      const cssLevel = level === 'default' ? 'primary' : level
      return `var(${paletteVar(mode, paletteKey, cssLevel, 'color_' + type)})`
    }

    // Palette default/primary references: palettes.neutral.default or palettes.neutral.primary
    const paletteDefaultMatch = /^palettes?\.([a-z0-9-]+)\.(default|primary)$/i.exec(
      pathParts.join('.'),
    )
    if (paletteDefaultMatch) {
      const [, paletteKey] = paletteDefaultMatch
      return `var(${paletteVar(mode, paletteKey, 'primary', 'color_tone')})`
    }

    // Palette alert/warning/success: palettes.alert (legacy format)
    const paletteCoreMatch = /^palettes?\.(alert|warning|success)$/i.exec(pathParts.join('.'))
    if (paletteCoreMatch) {
      const [, coreColor] = paletteCoreMatch
      return `var(${paletteCore(mode, coreColor)})`
    }

    // Palette black/white shortcuts: palettes.black or palettes.white
    const paletteBWMatch = /^palettes?\.(high-contrast|low-contrast)$/i.exec(pathParts.join('.'))
    if (paletteBWMatch) {
      const [, color] = paletteBWMatch
      return `var(${paletteCore(mode, color)})`
    }

    // Elevation references: elevations.elevation-0 or elevations.elevation-1
    const elevationKeyMatch = /^elevations?\.(elevation-\d+)$/i.exec(pathParts.join('.'))
    if (elevationKeyMatch) {
      const eMatch = /elevation-(\d+)/.exec(elevationKeyMatch[1])
      if (eMatch) {
        // Return elevation base without specific property
        return `var(--recursica_brand_modes_${mode}_elevations_elevation-${eMatch[1]})`
      }
    }

    // Elevation references: elevations.elevation-0.x-axis
    const elevationMatch = /^elevations?\.elevation-(\d+)\.(.+)$/i.exec(pathParts.join('.'))
    if (elevationMatch) {
      const [, elevationNum, prop] = elevationMatch
      return `var(${elevationVar(mode, elevationNum, prop.replace(/\./g, '_'))})`
    }

    // State references: state.disabled or states.disabled
    const stateMatch = /^states?\.(.+)$/i.exec(pathParts.join('.'))
    if (stateMatch) {
      const statePath = stateMatch[1].replace(/\./g, '-')
      return `var(--recursica_brand_modes_${mode}_states_${statePath})`
    }

    // Text-emphasis references: text-emphasis.low or text-emphasis.high
    const textEmphasisMatch = /^text-emphasis\.(low|high)$/i.exec(pathParts.join('.'))
    if (textEmphasisMatch) {
      const [, emphasis] = textEmphasisMatch
      return `var(--recursica_brand_modes_${mode}_text-emphasis_${emphasis})`
    }
  }

  return null
}

/**
 * Resolves a token reference to its actual value from the theme/tokens
 * This traverses the JSON structure to get the actual value
 */
export function resolveTokenReferenceToValue<T>(
  value: T,
  context: TokenReferenceContext,
  depth = 0,
): T | JsonValue | undefined {
  if (depth > 10) return undefined

  const parsed = parseTokenReference(value, context)
  if (!parsed) {
    // Not a brace reference, return as-is
    if (isJsonObject(value) && '$value' in value) {
      return resolveTokenReferenceToValue(value.$value, context, depth + 1)
    }
    return value
  }

  // Token references → get from token index
  if (parsed.type === 'token' && context.tokenIndex) {
    const path = parsed.resolvedPath || parsed.path.join('/')
    const tokenValue = context.tokenIndex.get(path)
    return resolveTokenReferenceToValue(tokenValue, context, depth + 1)
  }

  // Brand references → traverse theme JSON
  if (parsed.type === 'brand' && context.theme) {
    const theme = context.theme
    const root = isJsonObject(theme.brand) ? theme.brand : theme
    const modes = root.modes || root

    // Always use the mode from parsed (which comes from context.currentMode)
    // parsed.mode is always set to currentMode from context
    const mode = parsed.mode || context.currentMode || 'light'
    const node = walkThroughValueWrappers(childOf(modes, mode), parsed.path)

    return resolveTokenReferenceToValue(node, context, depth + 1)
  }

  // UIKit references → traverse UIKit JSON
  if (parsed.type === 'ui-kit' && context.uikit) {
    const node = walkThroughValueWrappers(context.uikit, parsed.path)

    return resolveTokenReferenceToValue(node, context, depth + 1)
  }

  return undefined
}

/** The child of `node` at `key`: an object property or an array index. */
function childOf(node: JsonValue | undefined, key: string): JsonValue | undefined {
  if (Array.isArray(node)) return node[Number(key)]
  if (isJsonObject(node)) return node[key]
  return undefined
}

/**
 * Walks `start` along `parts`. Where a step is missing on a token, it is looked up inside the
 * token's `$value` (composite tokens such as typography keep their fields there).
 */
function walkThroughValueWrappers(
  start: JsonValue | undefined,
  parts: string[],
): JsonValue | undefined {
  let node = start
  for (const part of parts) {
    if (!node) break

    // Check direct property, then inside the $value wrapper
    let next = childOf(node, part)
    if (next == null && isJsonObject(node) && '$value' in node) {
      next = childOf(node.$value, part)
    }

    node = next
  }
  return node
}

/**
 * Checks if a value is a token reference (brace reference)
 */
export function isTokenReference(value: unknown): boolean {
  return extractBraceContent(value) !== null
}

/**
 * Checks if a token reference uses a specific token family/level
 * Useful for detecting when a core color token changes
 */
export function tokenReferenceUsesToken(
  value: unknown,
  family: string,
  level: string,
  context?: TokenReferenceContext,
): boolean {
  const parsed = parseTokenReference(value, context)
  if (!parsed || parsed.type !== 'token') return false

  const path = parsed.path
  if (path.length < 3) return false

  // Check if path matches tokens.color.{family}.{level}
  if (path[0].toLowerCase() === 'color' && path[1] === family && path[2] === level) {
    return true
  }

  return false
}
