/**
 * Recursica JSON Transform - Scoped CSS
 *
 * Self-contained transform: takes tokens, brand, uikit JSON and produces
 * recursica_variables_scoped.css. No imports from the project.
 * Portable to other projects or standalone npm package.
 *
 * Architecture: See docs/SCOPED_CSS_ARCHITECTURE.md.
 * - :root holds ALL variables with specific (full-path) names so every ref resolves at root.
 * - Theme and layer blocks only set generic names that alias to root (var(specificNameOnRoot)).
 * - No generic names on root; no values in blocks that reference vars outside root.
 */

/**
 * The ui-kit may be written in the short layer form: a `layers` block holding `layer-0` in full,
 * and the layers above it carrying only what they do differently. Every reference in it is a real
 * token path, correct as written for the layer it sits in; expanding `layer-0` into the layers
 * above shifts its layer references by the same distance, stopping at the top layer. That is how a
 * card ends up one layer proud of the surface behind it.
 *
 * Expanding here means this transform accepts either form and emits exactly the same CSS.
 * (Inlined rather than imported: this file is deliberately self-contained — see the header.)
 */
/** A JSON object from one of the input documents; its values are narrowed where they are read. */
type JsonObject = Record<string, unknown>

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const LAYER_KEYS = ['layer-0', 'layer-1', 'layer-2', 'layer-3']
const BASE_LAYER_KEY = 'layer-0'
const LAYERS_KEY = 'layers'

function shiftLayerRefsInValue(value: unknown, distance: number): unknown {
  if (distance === 0) return value
  if (typeof value === 'string') {
    return value.replace(
      /layers\.layer-(\d+)/g,
      (_m, n) => `layers.layer-${Math.min(Number(n) + distance, LAYER_KEYS.length - 1)}`,
    )
  }
  if (Array.isArray(value)) return value.map((v) => shiftLayerRefsInValue(v, distance))
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) out[k] = shiftLayerRefsInValue(v, distance)
    return out
  }
  return value
}

function expandUIKitLayers(node: JsonObject): JsonObject {
  const walk = (n: unknown): unknown => {
    if (Array.isArray(n)) return n.map(walk)
    return isJsonObject(n) ? walkObject(n) : n
  }
  const walkObject = (n: JsonObject): JsonObject => {
    const blocks = n[LAYERS_KEY]
    if (isJsonObject(blocks)) {
      const blockKeys = Object.keys(blocks).filter((k) => !k.startsWith('$'))
      if (blockKeys.length > 0 && blockKeys.every((k) => LAYER_KEYS.includes(k))) {
        const out: JsonObject = {}
        for (const [k, v] of Object.entries(n)) if (k !== LAYERS_KEY) out[k] = walk(v)
        const base = blocks[BASE_LAYER_KEY]
        LAYER_KEYS.forEach((layer, i) => {
          const merged: JsonObject = {}
          for (const [k, v] of Object.entries(isJsonObject(base) ? base : {})) {
            merged[k] = shiftLayerRefsInValue(JSON.parse(JSON.stringify(v)), i)
          }
          // An override is written for the layer it applies to, so it is used as-is.
          const override = blocks[layer]
          for (const [k, v] of Object.entries(isJsonObject(override) ? override : {})) {
            merged[k] = JSON.parse(JSON.stringify(v))
          }
          out[layer] = walkObject(merged)
        })
        return out
      }
    }
    const out: JsonObject = {}
    for (const [k, v] of Object.entries(n)) out[k] = walk(v)
    return out
  }
  return walkObject(node)
}

const FILENAME = 'recursica_variables_scoped.css'
const PREFIX = '--recursica_'
const TRANSFORM_VERSION = '1.8.0'

/** Maps brand.typography $value keys (camelCase) to CSS property names. */
const TYPOGRAPHY_JSON_TO_CSS_PROP: Record<string, string> = {
  fontFamily: 'font-family',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  fontStyle: 'font-style',
  letterSpacing: 'letter-spacing',
  lineHeight: 'line-height',
  textCase: 'text-transform',
  textDecoration: 'text-decoration',
}

/** Output file from the transform. */
export type ExportFile = { filename: string; contents: string }

/** Input JSON: tokens, brand, and uikit design tokens. */
export interface RecursicaJsonInput {
  tokens: Record<string, unknown>
  brand: Record<string, unknown>
  uikit: Record<string, unknown>
}

/**
 * Reads the source JSON version from $extensions["recursica.metadata"].version, checked in
 * tokens/uikit/brand order (all three are expected to be kept in sync). Falls back to
 * "unknown" so a missing/older JSON file doesn't crash the export.
 */
function getSourceJsonVersion(json: RecursicaJsonInput): string {
  for (const doc of [json.tokens, json.uikit, json.brand]) {
    const extensions = isJsonObject(doc) ? doc['$extensions'] : undefined
    const metadata = isJsonObject(extensions) ? extensions['recursica.metadata'] : undefined
    const version = isJsonObject(metadata) ? metadata.version : undefined
    if (typeof version === 'string' && version.length > 0) return version
  }
  return 'unknown'
}

/** Validation error: JSON path where the problem was found and description. */
export interface TransformError {
  path: string
  message: string
}

/** Scope for CSS variable placement: root, theme-only, or theme+layer. */
type ScopeKind = 'root' | { theme: 'light' | 'dark' } | { theme: 'light' | 'dark'; layer: string }

/**
 * Converts a JSON path to a CSS variable name.
 * Underscores in key names are escaped as __ to avoid ambiguity with segment separators.
 * @param path - Dot-separated path (e.g. tokens.colors.scale-02.500)
 * @returns CSS var name (e.g. --recursica_tokens_colors_scale-02_500)
 */
function pathToVarName(path: string): string {
  const segments = path.split('.').filter(Boolean)
  if (segments.length === 0) return ''
  const escaped = segments.map((seg) => seg.replace(/_/g, '__'))
  return PREFIX + escaped.join('_')
}

/**
 * Returns the var name for a path in a scoped context. For theme/layer scopes,
 * strips the theme and layer from the path so the selector provides context.
 * Underscores in key names are escaped as __.
 * @param path - Full JSON path
 * @param scope - Where this var will be emitted (root, theme, or theme+layer)
 */
function pathToScopedVarName(path: string, scope: ScopeKind): string {
  if (scope === 'root') return pathToVarName(path)
  const escapeSegments = (s: string) =>
    s
      .split('.')
      .map((seg) => seg.replace(/_/g, '__'))
      .join('_')
  if ('layer' in scope) {
    const layerPrefix = `brand.modes.${scope.theme}.layers.layer-${scope.layer}.`
    if (path.startsWith(layerPrefix)) {
      const rest = path.slice(layerPrefix.length)
      return PREFIX + 'brand_layer_' + scope.layer + '_' + escapeSegments(rest)
    }
  }
  if ('theme' in scope && !('layer' in scope)) {
    const themePrefix = `brand.modes.${scope.theme}.`
    if (path.startsWith(themePrefix)) {
      const rest = path.slice(themePrefix.length)
      if (rest.startsWith('layers.') && /^layers\.layer-\d+\./.test(rest))
        return pathToVarName(path)
      const restWithoutLayers = rest.replace(/^layers\.layer-\d+\./, '')
      if (restWithoutLayers !== rest) return pathToVarName(path)
      return PREFIX + 'brand_' + escapeSegments(rest)
    }
  }
  return pathToVarName(path)
}

/**
 * Returns the root (specific) variable name for a layer-specific ui-kit path.
 * Includes theme and layer in the name so root has one var per (theme, layer).
 * Example: ui-kit.components.Modal.properties.colors.layer-0.background, theme 'dark'
 *   → --recursica_ui-kit_modes_dark_layer_0_components_Modal_properties_colors_background
 */
function pathToRootVarNameLayerSpecificUIKit(path: string, theme: 'light' | 'dark'): string {
  const layer = getLayerFromUIKitPath(path)
  if (layer == null) return pathToVarName(path)
  const canonicalPath = getCanonicalUIKitPath(path)
  const canonicalVarName = pathToVarName(canonicalPath)
  const rest = canonicalVarName.slice((PREFIX + 'ui-kit_').length)
  return PREFIX + 'ui-kit_modes_' + theme + '_layer_' + layer + '_' + rest
}

/**
 * Determines which scope block a path belongs to.
 * tokens, brand.typography, brand.dimensions, ui-kit (except layer-specific) → root.
 * Layer-specific ui-kit paths (ui-kit.*.layer-N.*) are handled separately: emitted in theme+layer blocks only.
 * brand.modes.{light|dark}.* (excluding layers) → theme.
 * brand.modes.{light|dark}.layers.layer-N.* → theme+layer.
 */
function getScope(path: string): ScopeKind {
  if (
    path.startsWith('tokens.') ||
    path.startsWith('brand.typography.') ||
    path.startsWith('brand.dimensions.')
  )
    return 'root'
  if (path.startsWith('ui-kit.')) return 'root'
  const themeLayer = path.match(/^brand\.modes\.(light|dark)\.layers\.layer-(\d+)\./)
  if (themeLayer) return { theme: themeLayer[1] as 'light' | 'dark', layer: themeLayer[2] }
  const themeOnly = path.match(/^brand\.modes\.(light|dark)\./)
  if (themeOnly) return { theme: themeOnly[1] as 'light' | 'dark' }
  return 'root'
}

/**
 * Type guard: true if value is a JSON reference string like {path.to.thing}.
 */
function isRef(val: unknown): val is string {
  return typeof val === 'string' && /^\{[^}]+\}$/.test(val.trim())
}

/**
 * Extracts the path from a reference string.
 * @param ref - e.g. "{brand.palettes.neutral.100.color.tone}"
 * @returns e.g. "brand.palettes.neutral.100.color.tone"
 */
function extractRefPath(ref: string): string {
  return ref.trim().slice(1, -1).trim()
}

/**
 * Expands theme-relative refs using the current path as context.
 * e.g. brand.palettes.neutral.100 → brand.modes.light.palettes.neutral.100 when currentPath is in light theme.
 */
function expandRefPath(refPath: string, currentPath: string): string {
  let theme: string | null = null
  const themeMatch = currentPath.match(/^brand\.modes\.(light|dark)\./)
  if (themeMatch) theme = themeMatch[1]
  else if (currentPath.startsWith('ui-kit.')) theme = 'light'
  if (!theme || !refPath.startsWith('brand.')) return refPath

  const afterBrand = refPath.slice(6)
  const themeScoped = ['palettes', 'elevations', 'layers', 'states', 'text-emphasis']
  for (const key of themeScoped) {
    if (afterBrand === key || afterBrand.startsWith(key + '.')) {
      let expanded = `brand.modes.${theme}.${afterBrand}`
      if (
        afterBrand === 'palettes.black' ||
        afterBrand === 'palettes.white' ||
        afterBrand === 'palettes.high-contrast' ||
        afterBrand === 'palettes.low-contrast'
      ) {
        const colorKey = afterBrand.replace('palettes.', '')
        const normalizedKey =
          colorKey === 'black' ? 'high-contrast' : colorKey === 'white' ? 'low-contrast' : colorKey
        expanded = `brand.modes.${theme}.palettes.core-colors.${normalizedKey}.tone`
      }
      return expanded
    }
  }
  return refPath
}

/**
 * Returns candidate paths for alias resolution (e.g. tokens.size.X → tokens.sizes.X,
 * brand.typography.h3.font-family → brand.typography.h3.fontFamily).
 */
function resolvePathAlias(path: string): string[] {
  const candidates = [path]
  if (path.startsWith('tokens.font.')) {
    const fontAliases: [RegExp, string][] = [
      [/^tokens\.font\.letter-spacing\./, 'tokens.font.letter-spacings.'],
      [/^tokens\.font\.line-height\./, 'tokens.font.line-heights.'],
      [/^tokens\.font\.size\./, 'tokens.font.sizes.'],
      [/^tokens\.font\.weight\./, 'tokens.font.weights.'],
    ]
    for (const [re, replacement] of fontAliases) {
      if (re.test(path)) candidates.push(path.replace(re, replacement))
    }
    if (path.startsWith('tokens.font.sizes.') && path.endsWith('.me')) {
      candidates.push(path.replace(/\.me$/, '.md'))
    }
  }
  const m = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.(black|white|high-contrast|low-contrast)$/,
  )
  if (m) {
    const colorKey = m[2] === 'black' ? 'high-contrast' : m[2] === 'white' ? 'low-contrast' : m[2]
    candidates.push(`brand.modes.${m[1]}.palettes.core-colors.${colorKey}.tone`)
  }
  const coreBlackWhiteShort = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.core-(black|white)$/,
  )
  if (coreBlackWhiteShort)
    candidates.push(
      `brand.modes.${coreBlackWhiteShort[1]}.palettes.core-colors.${coreBlackWhiteShort[2] === 'black' ? 'high-contrast' : 'low-contrast'}.tone`,
    )
  const coreBlackWhite = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.core-colors\.(black|white|high-contrast|low-contrast)$/,
  )
  if (coreBlackWhite) candidates.push(`${path}.tone`)
  const coreColor = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.core-colors\.(warning|success|alert)$/,
  )
  if (coreColor) candidates.push(`${path}.tone`)
  const typographyProp = path.match(
    /^brand\.typography\.[^.]+\.(font-family|font-size|font-weight|letter-spacing|line-height|font-style|text-transform|text-case|text-decoration)$/,
  )
  if (typographyProp) {
    const kebabToCamel: Record<string, string> = {
      'font-family': 'fontFamily',
      'font-size': 'fontSize',
      'font-weight': 'fontWeight',
      'letter-spacing': 'letterSpacing',
      'line-height': 'lineHeight',
      'font-style': 'fontStyle',
      'text-transform': 'textCase',
      'text-case': 'textCase',
      'text-decoration': 'textDecoration',
    }
    const camel =
      kebabToCamel[typographyProp[1]] ||
      typographyProp[1].replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    candidates.push(
      path.replace(
        new RegExp(typographyProp[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'),
        camel,
      ),
    )
  }
  const paletteLevel = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.([^.]+)\.(\d{3,4}|default|primary)$/,
  )
  if (paletteLevel) candidates.push(`${path}.color.tone`)

  const layersInteractiveColor = path.match(
    /^brand\.modes\.(light|dark)\.layers\.(layer-\d+)\.elements\.interactive\.color$/,
  )
  if (layersInteractiveColor)
    candidates.push(
      `brand.modes.${layersInteractiveColor[1]}.layers.${layersInteractiveColor[2]}.elements.interactive.tone`,
    )

  if (path.match(/^brand\.dimensions\.border-radii\.md$/))
    candidates.push('brand.dimensions.border-radii.default')
  if (path.match(/^brand\.dimensions\.general\.xs$/)) candidates.push('brand.dimensions.general.sm')

  return candidates
}

/** Options when formatting a value for root (use specific names for refs, optional theme for ui-kit ref expansion). */
type FormatValueRootOptions = {
  refNamer: (path: string) => string
  themeForExpand?: 'light' | 'dark'
}

/**
 * Formats a value for CSS output. Validates refs and values; pushes errors to the errors array.
 * When options.refNamer is provided (for root output), refs use that namer and options.themeForExpand
 * controls which theme expandRefPath uses for theme-relative refs.
 */
function formatValue(
  val: unknown,
  currentPath: string,
  allVarNames: Set<string>,
  errors: TransformError[],
  options?: FormatValueRootOptions,
): string | null {
  if (val == null) return null
  const pathForExpand = options?.themeForExpand
    ? `brand.modes.${options.themeForExpand}.layers.layer-0`
    : currentPath
  const refNamer =
    options?.refNamer ?? ((path: string) => pathToScopedVarName(path, getScope(path)))

  if (isRef(val)) {
    const refPath = extractRefPath(val)
    const expanded = expandRefPath(refPath, pathForExpand)
    const candidates = resolvePathAlias(expanded)
    const resolved: string | null =
      candidates.find((p) => allVarNames.has(pathToVarName(p))) ?? null
    if (!resolved) {
      const varName = pathToVarName(expanded)
      const isTypographyGroup =
        expanded.startsWith('brand.typography.') &&
        (allVarNames.has(pathToVarName(`${expanded}.font-family`)) ||
          allVarNames.has(pathToVarName(`${expanded}.fontFamily`)) ||
          allVarNames.has(pathToVarName(`${expanded}.font-size`)) ||
          allVarNames.has(pathToVarName(`${expanded}.fontSize`)))

      if (!isTypographyGroup) {
        errors.push({
          path: currentPath,
          message: `Reference '${val}' targets non-existent var ${varName}`,
        })
      }
      return `var(${refNamer(expanded)})`
    }
    return `var(${refNamer(resolved)})`
  }

  if (typeof val === 'string') {
    // DTCG string tokens (hex colors, numeric strings, enum/keyword identifiers like
    // `center`/`dashed`, color aliases, `var(...)` refs) are all emitted bare: consumers
    // read them either as bare CSS keywords (`justify-content: center`) or as plain JS
    // strings via readCssVar() (e.g. familyNames.ts), and quoting breaks both.
    // Font-family stacks are a separate, legitimately-quoted case handled by the array branch below.
    if (val === '') return '""' // empty value would otherwise vanish from the declaration entirely
    if (val.includes('var(')) return val // nested var() ref — bare parens here are expected, not a stray structural char
    if (/[{}[\]();!]/.test(val)) return `"${val.replace(/"/g, '\\"')}"` // structural chars would break CSS var parsing if left bare
    return val
  }

  if (typeof val === 'number') {
    if (!Number.isFinite(val)) {
      errors.push({ path: currentPath, message: `Invalid number: ${val}` })
      return String(val)
    }
    return String(val)
  }

  if (typeof val === 'object' && val !== null && 'value' in val) {
    const obj = val as { value: unknown; unit?: string }
    if (isRef(obj.value)) {
      const refPath = extractRefPath(obj.value)
      const expanded = expandRefPath(refPath, pathForExpand)
      const candidates = resolvePathAlias(expanded)
      const resolved: string | null =
        candidates.find((p) => allVarNames.has(pathToVarName(p))) ?? null
      if (!resolved) {
        const varName = pathToVarName(expanded)
        errors.push({
          path: currentPath,
          message: `Reference '${obj.value}' targets non-existent var ${varName}`,
        })
      }
      const target = resolved || expanded
      return `var(${refNamer(target)})`
    }
    if (typeof obj.value === 'number') {
      const rawUnit = obj.unit || 'px'
      const unit = rawUnit === 'percentage' ? '%' : rawUnit
      if (!Number.isFinite(obj.value)) {
        errors.push({ path: currentPath, message: `Invalid dimension value: ${obj.value}` })
      }
      return `${obj.value}${unit}`
    }
  }

  if (Array.isArray(val)) {
    return val.map((v) => (typeof v === 'string' ? `"${v}"` : String(v))).join(', ')
  }

  errors.push({ path: currentPath, message: `Unsupported value type: ${typeof val}` })
  return null
}

/** Entry from flatten: path, value, and optional $type when the token had a $value wrapper. */
type FlatEntry = { path: string; value: unknown; type?: string; comment?: string }

/**
 * Recursively collects path/value pairs from the JSON structure.
 * Handles $value wrappers, nested objects, leaf primitives, and dimension objects.
 * When a token has $value, we also pass $type so null values can get a type-based fallback.
 */
function collectVars(obj: unknown, pathPrefix: string, out: FlatEntry[]): void {
  if (obj == null) return

  if (typeof obj === 'string' || typeof obj === 'number') {
    out.push({ path: pathPrefix, value: obj })
    return
  }
  if (
    typeof obj === 'object' &&
    obj !== null &&
    !Array.isArray(obj) &&
    'value' in obj &&
    'unit' in (obj as object)
  ) {
    out.push({ path: pathPrefix, value: obj })
    return
  }

  if (typeof obj === 'object' && !Array.isArray(obj)) {
    const record = obj as Record<string, unknown>
    if ('$value' in record) {
      // Skip recursica.component tokens: they reference a component node (not a scalar),
      // so no CSS var should be emitted for them.
      const extensions = record.$extensions as Record<string, unknown> | undefined
      if (extensions?.['recursica.component'] != null) return

      const v = record.$value
      // Prefer $type; fall back to $extensions['recursica.type'] for tokens
      // whose type is expressed via extensions (e.g. elevation tokens post-DTCG refactor)
      const dtcgType = typeof record.$type === 'string' ? (record.$type as string) : undefined
      const extType = !dtcgType ? (extensions?.['recursica.type'] as string | undefined) : undefined
      const tokenType = dtcgType ?? extType
      if (
        v != null &&
        typeof v === 'object' &&
        !Array.isArray(v) &&
        !('value' in v && 'unit' in v)
      ) {
        for (const [k, child] of Object.entries(v)) {
          if (k.startsWith('$')) continue
          collectVars(child, pathPrefix ? `${pathPrefix}.${k}` : k, out)
        }
        return
      }
      out.push({ path: pathPrefix, value: v, type: tokenType })
      return
    }
    for (const [k, v] of Object.entries(record)) {
      if (k.startsWith('$')) continue
      collectVars(v, pathPrefix ? `${pathPrefix}.${k}` : k, out)
    }
  }
}

/**
 * Flattens the input JSON into path/value entries.
 * Handles nested structure, elevation composites, and dark layer-0 interactive aliases.
 */
function flattenInput(json: RecursicaJsonInput): FlatEntry[] {
  const out: FlatEntry[] = []
  const tokens = (json.tokens as Record<string, unknown>)?.tokens ?? json.tokens
  const brand = (json.brand as Record<string, unknown>)?.brand ?? json.brand
  const uikit = (json.uikit as Record<string, unknown>)?.['ui-kit'] ?? json.uikit

  if (tokens) collectVars(tokens, 'tokens', out)
  if (brand) collectVars(brand, 'brand', out)
  if (uikit) collectVars(uikit, 'ui-kit', out)

  injectVariantAliases(out)
  injectTypographyAliases(out)

  if (brand) injectElevationComposites(brand as Record<string, unknown>, out)
  injectDarkLayer0InteractiveAliases(out)

  // Remove original typography group references that were expanded into individual properties
  return out.filter((e) => e.type !== 'DELETED_TYPOGRAPHY_REF')
}

/**
 * Traverses entries and finds variant tokens that reference other tokens.
 * For each property in the referenced variant, creates a new alias variable
 * under the variant's path, effectively mapping the active variant's styles.
 */
function injectVariantAliases(out: FlatEntry[]): void {
  const variants = out.filter((e) => e.type === 'variant' && typeof e.value === 'string')
  for (const entry of variants) {
    const trimmed = (entry.value as string).trim()
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) continue
    const inner = trimmed.slice(1, -1).trim()
    const prefix = inner + '.'

    const len = out.length
    for (let i = 0; i < len; i++) {
      const child = out[i]
      if (child.path.startsWith(prefix)) {
        const subPath = child.path.slice(prefix.length)
        const newPath = entry.path + '.' + subPath
        out.push({
          path: newPath,
          value: `{${child.path}}`,
          comment: `Variant Reference: ${inner}`,
        })
      }
    }
  }
}

/**
 * Traverses entries and finds typography tokens that reference other typography groups.
 * For each property in the referenced typography group, creates a new alias variable
 * under the typography's path, effectively mapping the typography group's styles.
 */
function injectTypographyAliases(out: FlatEntry[]): void {
  const typographies = out.filter((e) => e.type === 'typography' && typeof e.value === 'string')
  for (const entry of typographies) {
    const trimmed = (entry.value as string).trim()
    if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) continue
    const inner = trimmed.slice(1, -1).trim()
    const prefix = inner + '.'

    let injectedAny = false
    const len = out.length
    for (let i = 0; i < len; i++) {
      const child = out[i]
      if (child.path.startsWith(prefix)) {
        const subPath = child.path.slice(prefix.length)
        const newPath = entry.path + '.' + subPath
        out.push({
          path: newPath,
          value: `{${child.path}}`,
          type: child.type,
          comment: `Typography Reference: ${inner}`,
        })
        injectedAny = true
      }
    }

    // If we successfully injected children, mark the base group reference for deletion
    // so we don't emit a meaningless base CSS variable.
    if (injectedAny) {
      entry.type = 'DELETED_TYPOGRAPHY_REF'
    }
  }
}

/**
 * Dark theme layers use color/hover-color but ui-kit expects tone/on-tone/tone-hover/on-tone-hover.
 * Adds synthetic entries so dark layer-0..3 emit the same semantic names as light (refs resolve on root).
 */
function injectDarkLayer0InteractiveAliases(out: Array<{ path: string; value: unknown }>): void {
  const paths = new Set(out.map((e) => e.path))
  for (const layer of ['0', '1', '2', '3']) {
    const base = `brand.modes.dark.layers.layer-${layer}.elements.interactive`
    const hasColor = paths.has(`${base}.color`)
    const hasHoverColor = paths.has(`${base}.hover-color`)
    const hasTone = paths.has(`${base}.tone`)
    const hasOnTone = paths.has(`${base}.on-tone`)

    // Legacy support: map old color/hover-color to tone/on-tone
    if (!hasTone && (hasColor || hasHoverColor)) {
      if (hasColor) out.push({ path: `${base}.tone`, value: `{${base}.color}` })
      if (hasHoverColor) out.push({ path: `${base}.tone-hover`, value: `{${base}.hover-color}` })
      if (!hasOnTone)
        out.push({
          path: `${base}.on-tone`,
          value: '{brand.palettes.core-colors.interactive.on-tone}',
        })
      out.push({
        path: `${base}.on-tone-hover`,
        value: '{brand.palettes.core-colors.interactive.on-tone}',
      })
    }

    // Synthesize on-tone from core palette when tone exists but on-tone is missing
    if (hasTone && !hasOnTone) {
      out.push({
        path: `${base}.on-tone`,
        value: '{brand.palettes.core-colors.interactive.on-tone}',
      })
    }
  }
}

/**
 * Injects composite box-shadow vars for each elevation in brand.modes.{light,dark}.elevations.
 * The composite is built from var refs to the part vars (x, y, blur, spread, color).
 */
function injectElevationComposites(
  brand: Record<string, unknown>,
  out: Array<{ path: string; value: unknown }>,
): void {
  const modes = (brand as Record<string, unknown>)?.modes as Record<string, unknown> | undefined
  if (!modes) return
  for (const [theme, themeData] of Object.entries(modes)) {
    const elevations = (themeData as Record<string, unknown>)?.elevations as
      Record<string, unknown> | undefined
    if (!elevations) continue
    for (const [name, elev] of Object.entries(elevations)) {
      const v = elev as Record<string, unknown> | undefined
      const val = v?.$value as Record<string, unknown> | undefined
      if (!val || typeof val !== 'object') continue
      const basePath = `brand.modes.${theme}.elevations.${name}`
      const x = pathToVarName(`${basePath}.x`)
      const y = pathToVarName(`${basePath}.y`)
      const blur = pathToVarName(`${basePath}.blur`)
      const spread = pathToVarName(`${basePath}.spread`)
      const color = pathToVarName(`${basePath}.color`)
      const composite = `var(${x}) var(${y}) var(${blur}) var(${spread}) var(${color})`
      out.push({ path: basePath, value: composite })
    }
  }
}

/**
 * Returns the map key for a scope (root, light, dark, light+layer-0, etc.).
 */
function getScopeKey(scope: ScopeKind): string {
  if (scope === 'root') return 'root'
  if ('layer' in scope) return `${scope.theme}+layer-${scope.layer}`
  return scope.theme
}

/** True if path is a ui-kit path that includes a layer segment (e.g. ...colors.layer-0.background). */
function isLayerSpecificUIKitPath(path: string): boolean {
  return path.startsWith('ui-kit.') && /\.layer-\d+(\.|$)/.test(path)
}

/** Removes the .layer-N. segment so one canonical name is used for all layers. */
function getCanonicalUIKitPath(path: string): string {
  return path.replace(/\.layer-\d+(\.|$)/, (_m, tail: string) => tail)
}

/** Extracts the layer number from a ui-kit path (e.g. layer-1 from ...colors.layer-1.background). */
function getLayerFromUIKitPath(path: string): string | null {
  const m = path.match(/\.layer-(\d+)(?:\.|$)/)
  return m ? m[1] : null
}

const LAYER_SPECIFIC_ROOT_PATTERN = /^--recursica_ui-kit_modes_(light|dark)_layer_(\d+)_(.+)$/

/** Extract canonical var name from a root layer-specific var name, or null if not layer-specific. */
function rootLayerSpecificNameToCanonical(rootName: string): string | null {
  const m = rootName.match(LAYER_SPECIFIC_ROOT_PATTERN)
  if (!m) return null
  return PREFIX + 'ui-kit_' + m[3]
}

/**
 * Builds root var name for layer-specific ui-kit from canonical name and theme/layer.
 */
function pathToRootVarNameFromCanonical(
  canonicalVarName: string,
  theme: 'light' | 'dark',
  layer: string,
): string {
  const rest = canonicalVarName.slice((PREFIX + 'ui-kit_').length)
  return PREFIX + 'ui-kit_modes_' + theme + '_layer_' + layer + '_' + rest
}

/**
 * Validates that every canonical layer-specific ui-kit var is defined in the JSON for every layer.
 * Pushes to errors when a var appears in only some layers (incomplete JSON).
 */
function validateLayerSpecificUIKitRootComplete(
  entries: FlatEntry[],
  errors: TransformError[],
): void {
  const layersByCanonical = new Map<string, Set<string>>()
  for (const { path } of entries) {
    if (!isLayerSpecificUIKitPath(path)) continue
    const layer = getLayerFromUIKitPath(path)
    if (layer == null) continue
    const canonicalPath = getCanonicalUIKitPath(path)
    const canonicalName = pathToVarName(canonicalPath)
    if (!layersByCanonical.has(canonicalName)) layersByCanonical.set(canonicalName, new Set())
    layersByCanonical.get(canonicalName)!.add(layer)
  }

  const sortedLayers = ['0', '1', '2', '3']
  for (const [canonical, layers] of layersByCanonical) {
    if (layers.size === sortedLayers.length) continue
    const missing = sortedLayers.filter((l) => !layers.has(l))
    const definedIn = [...layers].sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).join(', ')
    const pathHint = canonical.replace(PREFIX, '').replace(/_/g, '.')
    errors.push({
      path: pathHint,
      message: `Layer-specific ui-kit var is defined only in layer(s) ${definedIn}; missing in layer(s) ${missing.join(', ')}. Add explicit values in recursica_ui-kit.json for every layer.`,
    })
  }
}

/**
 * Ensures every canonical layer-specific ui-kit var has all 8 root vars (2 modes × 4 layers).
 * Missing (theme, layer) combinations get a type-appropriate fallback from an existing value.
 */
function fillMissingLayerSpecificUIKitRootVars(rootVarsMap: Map<string, string>): void {
  const canonicalToExampleValue = new Map<string, string>()
  for (const [rootName, value] of rootVarsMap) {
    const canonical = rootLayerSpecificNameToCanonical(rootName)
    if (canonical == null) continue
    if (!canonicalToExampleValue.has(canonical)) canonicalToExampleValue.set(canonical, value)
  }

  const modes: Array<'light' | 'dark'> = ['light', 'dark']
  const layers = ['0', '1', '2', '3']
  for (const canonical of canonicalToExampleValue.keys()) {
    const exampleValue = canonicalToExampleValue.get(canonical) ?? 'transparent'
    const fallback = fallbackForMissingLayerVar(exampleValue)
    for (const theme of modes) {
      for (const layer of layers) {
        const name = pathToRootVarNameFromCanonical(canonical, theme, layer)
        if (!rootVarsMap.has(name)) rootVarsMap.set(name, fallback)
      }
    }
  }
}

/**
 * The layer-agnostic form of a brand layer var: `--recursica_brand_layer_1_properties_surface`
 * becomes `--recursica_brand_layer_properties_surface`. Each theme+layer block defines these to
 * point at its own layer, so a value written with them resolves to whichever layer it lands in.
 */
function toLayerAgnosticBrandVar(name: string): string | null {
  const m = /^(--recursica_brand_layer_)(\d+)_(.+)$/.exec(name)
  return m ? `${m[1]}${m[3]}` : null
}

/** Rewrites every brand layer reference in a value to its layer-agnostic form. */
function withLayerAgnosticBrandRefs(value: string): string {
  return value.replace(/--recursica_brand_layer_\d+_/g, '--recursica_brand_layer_')
}

/** The root var name for a property that is the same on every layer: mode in it, no layer. */
function layerlessRootName(canonicalVarName: string, theme: 'light' | 'dark'): string {
  return (
    PREFIX + 'ui-kit_modes_' + theme + '_' + canonicalVarName.slice((PREFIX + 'ui-kit_').length)
  )
}

/**
 * Finds the ui-kit properties that hold the same value on every layer, once a reference to
 * "layer N's" brand var is read as "this layer's". They are the large majority, and each one costs
 * eight root declarations plus eight aliases to say one thing. Emitting them once per mode, and
 * letting the layer blocks supply the brand vars they point at, is what the cascade is for.
 *
 * Returns canonical var name → theme → the single value to emit.
 */
function collectLayerInvariantUIKitValues(
  rootVarsMap: Map<string, string>,
): Map<string, Map<'light' | 'dark', string>> {
  const byCanonical = new Map<string, Map<'light' | 'dark', Map<string, string>>>()
  for (const [rootName, value] of rootVarsMap) {
    const canonical = rootLayerSpecificNameToCanonical(rootName)
    if (canonical == null) continue
    const theme: 'light' | 'dark' = rootName.includes('_modes_dark_') ? 'dark' : 'light'
    const layer = /_layer_(\d+)_/.exec(rootName)?.[1]
    if (layer == null) continue
    if (!byCanonical.has(canonical)) byCanonical.set(canonical, new Map())
    const perTheme = byCanonical.get(canonical)!
    if (!perTheme.has(theme)) perTheme.set(theme, new Map())
    perTheme.get(theme)!.set(layer, value)
  }

  const invariant = new Map<string, Map<'light' | 'dark', string>>()
  for (const [canonical, perTheme] of byCanonical) {
    const values = new Map<'light' | 'dark', string>()
    let sameEverywhere = true
    for (const theme of ['light', 'dark'] as const) {
      const byLayer = perTheme.get(theme)
      if (!byLayer || byLayer.size !== 4) {
        sameEverywhere = false
        break
      }
      const agnostic = [...byLayer.values()].map(withLayerAgnosticBrandRefs)
      if (new Set(agnostic).size !== 1) {
        sameEverywhere = false
        break
      }
      values.set(theme, agnostic[0])
    }
    if (sameEverywhere) invariant.set(canonical, values)
  }
  return invariant
}

/**
 * Returns a type-appropriate CSS fallback when the token $value is null.
 * Used for layer-specific ui-kit vars so we emit a valid value per type.
 */
function fallbackForNullByType(type: string | undefined): string {
  if (!type) return 'transparent'
  const t = type.toLowerCase()
  if (t === 'color') return 'transparent'
  if (t === 'dimension' || t === 'length') return '0'
  if (t === 'number') return '0'
  if (t === 'elevation') return 'none'
  if (t === 'string') return '""'
  if (t === 'fontFamily' || t === 'font-family') return '""'
  return 'transparent'
}

/**
 * Returns a type-appropriate fallback for a missing layer-specific ui-kit var,
 * inferred from an example value (from a layer that defines it).
 */
function fallbackForMissingLayerVar(exampleValue: string): string {
  const v = exampleValue.trim()
  if (
    /^#[0-9a-fA-F]{3,8}$/.test(v) ||
    v === 'transparent' ||
    /^rgba?\(/.test(v) ||
    /^hsla?\(/.test(v)
  )
    return 'transparent'
  if (v.startsWith('var(')) return 'transparent'
  if (/^-?\d+(\.\d+)?(px|rem|em|%|ex|ch)$/.test(v)) return '0'
  if (/^-?\d+(\.\d+)?$/.test(v)) return '0'
  if (v === 'none' || v === 'normal') return v
  if (/^"[^"]*"$/.test(v)) return '""'
  return 'transparent'
}

/**
 * Transforms tokens, brand, and uikit JSON into scoped CSS variables.
 * Architecture: root has all specific (full-path) names; theme/layer blocks have only generic aliases.
 * See docs/SCOPED_CSS_ARCHITECTURE.md.
 */
/* ── Breakpoints ───────────────────────────────────────────────────────────────
 *
 * `tokens.breakpoints.<name>` and `brand.breakpoints.<name>` are OPTIONAL groups holding a sparse
 * tree at the same paths as the base, carrying only the tokens that differ at that breakpoint.
 * No group means no responsive layer at all — the common case, and the reason nothing here runs
 * for a brand that does not use it.
 *
 * This works because every emitted value is a var() reference back to a single primitive
 * declaration: re-declaring just the overridden vars inside a media block re-resolves everything
 * downstream, so the delta in the JSON is the delta in the CSS. There is no second full export.
 *
 * The condition comes from `$extensions.com.recursica.breakpoint.condition`, or is derived from
 * the matching `brand.layout-grids.<name>`: a `max-width` makes a breakpoint that applies below the
 * base grid, a `min-width` one that applies above it. The base grid itself declares neither — it is
 * the plain CSS every breakpoint narrows or widens from.
 */
const BREAKPOINTS_KEY = 'breakpoints'
const BREAKPOINT_EXT = 'com.recursica.breakpoint'

type BreakpointOverride = {
  name: string
  condition: string
  width: number
  /** 'down' narrows from the base grid (max-width), 'up' widens from it (min-width). */
  direction: 'down' | 'up'
  trees: Array<{ prefix: string; tree: unknown }>
}

/** Reads a width off brand.layout-grids.<name>, following a `$value` wrapper. */
function layoutGridWidth(
  brandRoot: unknown,
  name: string,
  key: 'max-width' | 'min-width',
): number | null {
  const grids = isJsonObject(brandRoot) ? brandRoot['layout-grids'] : undefined
  const grid = isJsonObject(grids) ? grids[name] : undefined
  const node = isJsonObject(grid) ? grid[key] : undefined
  const raw = node && typeof node === 'object' && '$value' in node ? node.$value : node
  const num = typeof raw === 'number' ? raw : Number(raw)
  return Number.isFinite(num) ? num : null
}

/**
 * Layout grids as breakpoints.
 *
 * In the app a breakpoint is created by adding a `brand.layout-grids.<name>` entry with a
 * `min-width` and/or `max-width`; there is no separate `breakpoints` tree for it. This turns each
 * such grid into a breakpoint override so the CSS switches grid on viewport instead of leaving
 * every grid declared at once:
 *
 *   :root           --recursica_brand_layout-grids_columns: var(--recursica_brand_layout-grids_default_columns)
 *   @media (...)    --recursica_brand_layout-grids_columns: var(--recursica_brand_layout-grids_mobile_columns)
 *
 * Consumers read one set of names and the browser picks. The per-grid vars stay declared. Nothing
 * is added unless at least one non-default grid declares a width, so a brand with only the
 * `default` grid exports exactly as before.
 */

const BASE_GRID = 'default'
const WIDTH_KEYS = ['min-width', 'max-width']

type CollectedBreakpoint = { trees: Array<{ prefix: string; tree: unknown }>; ext?: unknown }

const isNode = (v: unknown): v is JsonObject => v !== null && typeof v === 'object'

/** The properties a grid contributes to the active grid: everything but its own width bounds. */
function gridProps(grid: JsonObject): string[] {
  return Object.keys(grid).filter(
    (k) => !k.startsWith('$') && !WIDTH_KEYS.includes(k) && isNode(grid[k]),
  )
}

/**
 * Adds the active-grid aliases to `base.brand` and one breakpoint entry per non-default grid with
 * a width. Returns the (possibly new) base; the input is never mutated.
 */
function addLayoutGridBreakpoints(
  base: RecursicaJsonInput,
  collected: Map<string, CollectedBreakpoint>,
): RecursicaJsonInput {
  const wrapper = base.brand
  if (!isNode(wrapper)) return base
  const inner = wrapper.brand
  const wrapped = isNode(inner)
  const root = wrapped ? inner : wrapper
  const grids = root['layout-grids']
  if (!isNode(grids)) return base
  const baseGrid = grids[BASE_GRID]
  if (!isNode(baseGrid)) return base

  const names = Object.keys(grids).filter((name) => {
    const grid = grids[name]
    if (name.startsWith('$') || name === BASE_GRID || !isNode(grid)) return false
    return WIDTH_KEYS.some((k) => grid[k] !== undefined)
  })
  const baseProps = gridProps(baseGrid)
  const alias = (grid: string, prop: string) => {
    const baseProp = baseGrid[prop]
    return {
      $type: (isNode(baseProp) ? baseProp.$type : undefined) ?? 'number',
      $value: `{brand.layout-grids.${grid}.${prop}}`,
    }
  }

  const activeGrid: Record<string, unknown> = {}
  for (const prop of baseProps) activeGrid[prop] = alias(BASE_GRID, prop)
  const nextRoot = { ...root, 'layout-grids': { ...grids, ...activeGrid } }
  const nextBase = { ...base, brand: wrapped ? { ...wrapper, brand: nextRoot } : nextRoot }

  for (const name of names) {
    const grid = grids[name]
    if (!isNode(grid)) continue
    const overrides: Record<string, unknown> = {}
    for (const prop of gridProps(grid)) overrides[prop] = alias(name, prop)
    if (Object.keys(overrides).length === 0) continue
    const entry = collected.get(name) ?? { trees: [] }
    entry.trees.push({ prefix: 'brand', tree: { 'layout-grids': overrides } })
    collected.set(name, entry)
  }

  return nextBase
}

/**
 * Splits the breakpoint groups off tokens/brand. Returns the input with those groups removed — so
 * the base output is byte-identical to a file that never had them — plus one entry per breakpoint.
 */
function extractBreakpoints(
  json: RecursicaJsonInput,
  errors: TransformError[],
): { base: RecursicaJsonInput; breakpoints: BreakpointOverride[] } {
  const base: RecursicaJsonInput = { ...json }
  const collected = new Map<string, CollectedBreakpoint>()

  for (const key of ['tokens', 'brand'] as const) {
    const wrapper: unknown = json[key]
    if (!isNode(wrapper)) continue
    const inner = wrapper[key]
    const wrapped = isNode(inner)
    const root = wrapped ? inner : wrapper
    const group = root[BREAKPOINTS_KEY]
    if (!isNode(group)) continue

    const strippedRoot = { ...root }
    delete strippedRoot[BREAKPOINTS_KEY]
    base[key] = wrapped ? { ...wrapper, [key]: strippedRoot } : strippedRoot

    for (const [name, tree] of Object.entries(group)) {
      if (name.startsWith('$') || !isNode(tree)) continue
      const { $extensions, ...overrides } = tree
      const entry = collected.get(name) ?? { trees: [] }
      entry.trees.push({ prefix: key, tree: overrides })
      const ext = isNode($extensions) ? $extensions[BREAKPOINT_EXT] : undefined
      if (ext) entry.ext = ext
      collected.set(name, entry)
    }
  }

  const withGrids = addLayoutGridBreakpoints(base, collected)
  const brandRoot = isNode(withGrids.brand)
    ? (withGrids.brand.brand ?? withGrids.brand)
    : withGrids.brand
  const breakpoints: BreakpointOverride[] = []

  for (const [name, { trees, ext }] of collected) {
    const declared = isNode(ext) && typeof ext.condition === 'string' ? ext.condition.trim() : ''
    const maxWidth = layoutGridWidth(brandRoot, name, 'max-width')
    const minWidth = layoutGridWidth(brandRoot, name, 'min-width')
    // A breakpoint usually has both bounds, which makes one query with two conditions.
    const parts: string[] = []
    if (minWidth != null) parts.push(`(min-width: ${minWidth}px)`)
    if (maxWidth != null) parts.push(`(max-width: ${maxWidth}px)`)
    const derived = parts.join(' and ')
    const condition = declared || derived
    if (!condition) {
      errors.push({
        path: `breakpoints.${name}`,
        message: `Breakpoint "${name}" has no condition: add $extensions["${BREAKPOINT_EXT}"].condition, or a brand.layout-grids.${name}.max-width (applies below the base grid) or .min-width (above it) to derive it from.`,
      })
      continue
    }
    // A bounded breakpoint is ordered by its ceiling, one that only has a floor by that floor.
    const declaredMax = Number(/max-width:\s*(\d+(?:\.\d+)?)/.exec(condition)?.[1])
    const declaredMin = Number(/min-width:\s*(\d+(?:\.\d+)?)/.exec(condition)?.[1])
    const ceiling = maxWidth ?? (Number.isFinite(declaredMax) ? declaredMax : null)
    const floor = minWidth ?? (Number.isFinite(declaredMin) ? declaredMin : null)
    const direction: 'down' | 'up' = ceiling != null ? 'down' : 'up'
    const width = ceiling ?? floor ?? Number.POSITIVE_INFINITY
    breakpoints.push({ name, condition, width, direction, trees })
  }

  return { base: withGrids, breakpoints }
}
/**
 * Renders one media block per breakpoint, holding only the overridden declarations.
 *
 * Ordered so the closest matching breakpoint is last and therefore wins. The max-width blocks come
 * first, widest to narrowest: at 400px both `(max-width: 810px)` and `(max-width: 480px)` match, and
 * the later block applies. The min-width blocks follow, narrowest to widest, for the same reason in
 * the other direction. Ordering off the declared widths rather than key order keeps output
 * independent of how the JSON happens to be written.
 */
function renderBreakpointBlocks(
  breakpoints: BreakpointOverride[],
  allRootNames: Set<string>,
  errors: TransformError[],
): string {
  if (breakpoints.length === 0) return ''
  const blocks: string[] = []

  const ordered = [...breakpoints].sort((a, b) => {
    if (a.direction !== b.direction) return a.direction === 'down' ? -1 : 1
    return a.direction === 'down' ? b.width - a.width : a.width - b.width
  })
  for (const bp of ordered) {
    const decls: string[] = []
    for (const { prefix, tree } of bp.trees) {
      const entries: FlatEntry[] = []
      collectVars(tree, prefix, entries)
      for (const { path, value, type } of entries) {
        let formatted = formatValue(value, path, allRootNames, errors, {
          refNamer: (p: string) =>
            isLayerSpecificUIKitPath(p)
              ? pathToRootVarNameLayerSpecificUIKit(p, 'light')
              : pathToVarName(p),
        })
        if (formatted == null) formatted = fallbackForNullByType(type)
        if (formatted == null) continue
        decls.push(`    ${pathToVarName(path)}: ${formatted};`)
      }
    }
    if (decls.length === 0) continue
    blocks.push(
      `/* Breakpoint: ${bp.name} */\n@media ${bp.condition} {\n  :root {\n${decls.join('\n')}\n  }\n}`,
    )
  }

  return blocks.length ? `\n${blocks.join('\n\n')}\n` : ''
}

/**
 * A token with `$value: null` has no value to emit: `null` means "no declaration", not "some
 * empty value". Layer-specific ui-kit vars still take a type fallback (`transparent`, `0`) because
 * one must exist for every layer. A null **string** token (the only other case in practice —
 * `tokens.font.cases.original`) has no such requirement and no sensible literal stand-in — `""` is
 * not a valid value for any CSS property. Rather than skip the declaration, emit the CSS-wide
 * keyword `unset`: a custom property declared `unset` at `:root` resolves to the guaranteed-invalid
 * value (nothing to inherit from at the root), and any `var()` reference to a guaranteed-invalid
 * value makes the *consuming* declaration invalid at computed-value time — falling back to inherit
 * (inherited properties, e.g. text-transform) or initial (non-inherited). That's the same end
 * result as omitting the declaration, but every var in the alias chain (~67 text-transform
 * declarations alias this one) stays declared and wireable instead of vanishing along with it —
 * see docs/UPDATING_THEME_FILES.md. Note this is about the *value*, not the property:
 * `tokens.font.decorations.none` holds the real keyword `none` and is emitted like any other value.
 */
function isNullStringToken(value: unknown, tokenType: string | undefined): boolean {
  return value == null && tokenType === 'string'
}

/** Brand groups whose value differs by theme. A ui-kit value that references one is theme-dependent. */
const THEME_SCOPED_BRAND_GROUPS = ['palettes', 'elevations', 'layers', 'states', 'text-emphasis']

/** The reference path inside a value, whether written as a bare ref or as `{ value: ref }`. */
function refPathOfValue(value: unknown): string | null {
  if (isRef(value)) return extractRefPath(value)
  if (
    value &&
    typeof value === 'object' &&
    'value' in value &&
    isRef((value as { value: unknown }).value)
  ) {
    return extractRefPath((value as { value: string }).value)
  }
  return null
}

/**
 * Finds the ui-kit values outside the per-layer groups that depend on the theme: those that
 * reference a theme-scoped brand group, or another ui-kit value that does. They cannot be written
 * once on `:root`, since `:root` has no theme to resolve against and would pin them to one mode.
 * They are emitted once per mode, with the mode in the name, and the theme blocks alias the
 * generic name to the right one, as for the per-layer values.
 */
function collectThemeDependentUIKitPaths(entries: FlatEntry[]): Set<string> {
  const candidates = entries.filter(
    (e) =>
      e.path.startsWith('ui-kit.') && !isLayerSpecificUIKitPath(e.path) && e.type !== 'variant',
  )
  const dependent = new Set<string>()
  let changed = true
  while (changed) {
    changed = false
    for (const { path, value } of candidates) {
      if (dependent.has(path)) continue
      const ref = refPathOfValue(value)
      if (ref == null) continue
      let themed = false
      if (ref.startsWith('brand.')) {
        const afterBrand = ref.slice('brand.'.length)
        themed = THEME_SCOPED_BRAND_GROUPS.some(
          (g) => afterBrand === g || afterBrand.startsWith(g + '.'),
        )
      } else if (ref.startsWith('ui-kit.')) {
        themed = dependent.has(ref) || resolvePathAlias(ref).some((q) => dependent.has(q))
      }
      if (themed) {
        dependent.add(path)
        changed = true
      }
    }
  }
  return dependent
}

/** States, lowest to highest priority. Later blocks win at equal specificity. Mirrors UIKIT_STATE_PRIORITY. */
const CONTRACT_STATE_PRIORITY = ['visited', 'active', 'error', 'disabled']

/** States that also have a native pseudo-class. The contract emits both, so an adapter can use either the attribute or the browser's own state. */
const CONTRACT_STATE_PSEUDO: Record<string, string> = { visited: ':visited' }

/**
 * Non-state axis values the browser already exposes through ARIA. The contract emits the attribute selector and this one,
 * so an adapter can rely on the element's own aria-* instead of mirroring it into data-recursica-*. :where() keeps the
 * specificity equal to the attribute form, so state blocks still win. Only signals that do not depend on one UI kit's DOM
 * shape belong here: ARIA any element can carry, and :has(input:...) on a root that contains the native input at any depth.
 * A direct-child form such as :has(> input) does not belong here.
 */
const CONTRACT_NATIVE_AXIS_SELECTORS: Record<string, Record<string, Record<string, string>>> = {
  'accordion-header': {
    appearance: {
      open: ':where([aria-expanded="true"])',
      closed: ':where([aria-expanded="false"])',
    },
  },
  'tabs-item': {
    'selection-states': {
      active: ':where([aria-selected="true"])',
      inactive: ':where([aria-selected="false"])',
    },
  },
  // Input-based controls: contract rule is that the data-recursica root contains the native <input> as a descendant.
  // :has() inside :where() adds no specificity. No assumption is made about how deep the input sits.
  checkbox: {
    'selection-states': {
      checked: ':where(:has(input:checked:not(:indeterminate)))',
      indeterminate: ':where(:has(input:indeterminate))',
      unchecked: ':where(:has(input:not(:checked):not(:indeterminate)))',
    },
  },
  'radio-button': {
    'selection-states': {
      selected: ':where(:has(input:checked))',
      unselected: ':where(:has(input:not(:checked)))',
    },
  },
  chip: {
    'selection-states': {
      selected: ':where(:has(input:checked))',
      unselected: ':where(:has(input:not(:checked)))',
    },
  },
  switch: {
    'selection-states': {
      selected: ':where(:has(input:checked))',
      unselected: ':where(:has(input:not(:checked)))',
    },
  },
  'segmented-control-item': {
    'selection-states': {
      selected: ':where(:has(input:checked))',
      unselected: ':where(:has(input:not(:checked)))',
    },
  },
}

const isContractNode = isJsonObject

/** Leaf property ids under a `properties` node, with the per-layer groups collapsed (colors.layers.layer-N.x -> colors_x). */
function contractPropertyIds(node: unknown, path: string[] = [], out: string[] = []): string[] {
  if (!isContractNode(node)) return out
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$') || !isContractNode(child)) continue
    if ('$value' in child) {
      const id = [...path, key]
        .filter((seg) => seg !== 'layers' && !/^layer-\d+$/.test(seg))
        .join('_')
      if (!out.includes(id)) out.push(id)
    } else {
      contractPropertyIds(child, [...path, key], out)
    }
  }
  return out
}

/**
 * Emits, per component that has variants, the rules that point the stable root names
 * (--recursica_ui-kit_components_<c>_properties_*) at the variant that owns each property. The
 * adapter sets data-recursica="<c>" and one data-recursica-<axis> attribute per axis (named after the
 * JSON key); data-recursica-<state> marks a state. There are no defaults: an unset attribute matches
 * no rule. Each property has one owner, so only states override, and those come last in priority order.
 */
export function renderComponentContracts(uikitDoc: unknown): string {
  if (!isContractNode(uikitDoc)) return ''
  const uiKit = uikitDoc['ui-kit']
  const components = (isContractNode(uiKit) ? uiKit.components : undefined) ?? uikitDoc.components
  if (!isContractNode(components)) return ''
  let out = ''
  for (const name of Object.keys(components)) {
    const component = components[name]
    const variants = isContractNode(component) ? component.variants : undefined
    if (!isContractNode(variants)) continue
    const prefix = `${PREFIX}ui-kit_components_${name}_`
    const blocks: string[] = []
    const stateBlocks: Array<{ state: string; css: string }> = []

    const block = (selector: string, ownerPath: string[], properties: unknown): string => {
      const ids = contractPropertyIds(properties)
      if (ids.length === 0) return ''
      const owner = ownerPath.join('_')
      let css = `${selector} {\n`
      for (const id of ids)
        css += `  ${prefix}properties_${id}: var(${prefix}${owner}_properties_${id});\n`
      return css + `}\n`
    }
    // Each position carries the attribute form and, when one exists, the native form; nested blocks combine them all.
    const visit = (node: JsonObject, selectors: string[], ownerPath: string[]): void => {
      const join = (suffixes: string[]) =>
        selectors.flatMap((sel) => suffixes.map((suf) => `${sel}${suf}`))
      const axes = node.variants
      if (!isContractNode(axes)) return
      for (const [axis, values] of Object.entries(axes)) {
        if (!isContractNode(values)) continue
        for (const [value, child] of Object.entries(values)) {
          if (!isContractNode(child)) continue
          const childPath = [...ownerPath, 'variants', axis, value]
          if (axis === 'states') {
            const pseudo = CONTRACT_STATE_PSEUDO[value]
            const css = block(
              join([`[data-recursica-${value}]`, ...(pseudo ? [pseudo] : [])]).join(',\n'),
              childPath,
              child.properties,
            )
            if (css) stateBlocks.push({ state: value, css })
          } else {
            const native = CONTRACT_NATIVE_AXIS_SELECTORS[name]?.[axis]?.[value]
            const childSelectors = join([
              `[data-recursica-${axis}="${value}"]`,
              ...(native ? [native] : []),
            ])
            const css = block(childSelectors.join(',\n'), childPath, child.properties)
            if (css) blocks.push(css)
            visit(child, childSelectors, childPath)
          }
        }
      }
    }
    visit({ variants }, [`[data-recursica="${name}"]`], [])
    const rank = (state: string) => {
      const i = CONTRACT_STATE_PRIORITY.indexOf(state)
      return i < 0 ? CONTRACT_STATE_PRIORITY.length : i
    }
    stateBlocks.sort((a, b) => rank(a.state) - rank(b.state))
    const all = [...blocks, ...stateBlocks.map((b) => b.css)]
    if (all.length === 0) continue
    out += `\n/* ===== ${name}: component contract. Set data-recursica="${name}" and every axis attribute on the root; read only ${prefix}properties_*. ===== */\n`
    out += all.join('')
  }
  return out
}

export function recursicaJsonTransform(json: RecursicaJsonInput): ExportFile[] {
  const errors: TransformError[] = []
  // Split the optional breakpoint groups off first so the base output is unchanged by their
  // presence; they are rendered as media blocks after the base CSS is built.
  // Accept the collapsed layer form as well as the written-out one.
  const input: RecursicaJsonInput = { ...json, uikit: expandUIKitLayers(json.uikit) }
  const { base: baseJson, breakpoints } = extractBreakpoints(input, errors)
  const entries = flattenInput(baseJson)

  const themeDependent = collectThemeDependentUIKitPaths(entries)
  /** The root var a theme-dependent ui-kit value is written to for one mode. */
  const modeRootName = (path: string, theme: 'light' | 'dark'): string =>
    layerlessRootName(pathToVarName(path), theme)
  /** Names a ref target for a value emitted in `theme`: a theme-dependent target resolves per mode. */
  const nameRefFor =
    (theme: 'light' | 'dark') =>
    (p: string): string => {
      if (isLayerSpecificUIKitPath(p)) return pathToRootVarNameLayerSpecificUIKit(p, theme)
      return themeDependent.has(p) ? modeRootName(p, theme) : pathToVarName(p)
    }

  // 1. Build set of all root var names (so refs validate and we know what exists on root)
  const allRootNames = new Set<string>()
  for (const entry of entries) {
    const { path } = entry
    if (themeDependent.has(path)) {
      allRootNames.add(modeRootName(path, 'light'))
      allRootNames.add(modeRootName(path, 'dark'))
    }
    if (isLayerSpecificUIKitPath(path)) {
      allRootNames.add(pathToRootVarNameLayerSpecificUIKit(path, 'light'))
      allRootNames.add(pathToRootVarNameLayerSpecificUIKit(path, 'dark'))
      allRootNames.add(pathToVarName(path)) // Add base path for validation of refs targeting it
    } else {
      allRootNames.add(pathToVarName(path))
    }
  }

  // 2. Build root vars: every entry with specific name, values use pathToVarName for refs
  const rootVarsMap = new Map<string, string>()
  const rootVarsComments = new Map<string, string>()

  for (const entry of entries) {
    const { path, value, type: tokenType, comment } = entry
    // Handle $type: "variant" — extract variant name from brace reference path
    // e.g. {ui-kit.components.button.variants.styles.solid} → "solid"
    if (tokenType === 'variant' && typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        const inner = trimmed.slice(1, -1).trim()
        const lastSegment = inner.split('.').pop() || inner
        const rootName = pathToVarName(path)
        rootVarsMap.set(rootName, `"${lastSegment}"`)
        if (comment) rootVarsComments.set(rootName, comment)
        continue
      }
    }
    if (isLayerSpecificUIKitPath(path)) {
      const layer = getLayerFromUIKitPath(path)
      if (layer == null) continue
      for (const theme of ['light', 'dark'] as const) {
        let formatted = formatValue(value, path, allRootNames, errors, {
          refNamer: nameRefFor(theme),
          themeForExpand: theme,
        })
        if (formatted == null) formatted = fallbackForNullByType(tokenType)
        if (formatted == null) continue
        const rootName = pathToRootVarNameLayerSpecificUIKit(path, theme)
        rootVarsMap.set(rootName, formatted)
        if (comment) rootVarsComments.set(rootName, comment)
      }
      continue
    }

    if (themeDependent.has(path)) {
      for (const theme of ['light', 'dark'] as const) {
        const formatted = formatValue(value, path, allRootNames, errors, {
          refNamer: nameRefFor(theme),
          themeForExpand: theme,
        })
        if (formatted == null) continue
        const rootName = modeRootName(path, theme)
        rootVarsMap.set(rootName, formatted)
        if (comment) rootVarsComments.set(rootName, comment)
      }
      continue
    }

    if (isNullStringToken(value, tokenType)) {
      const rootName = pathToVarName(path)
      rootVarsMap.set(rootName, 'unset')
      if (comment) rootVarsComments.set(rootName, comment)
      continue
    }

    const formatted = formatValue(value, path, allRootNames, errors, {
      refNamer: nameRefFor('light'),
    })
    if (formatted == null) continue // nothing to emit (non-string null with no type fallback)
    const rootName = pathToVarName(path)
    rootVarsMap.set(rootName, formatted)
    if (comment) rootVarsComments.set(rootName, comment)
  }

  // Validate layer coverage in JSON (each canonical must be defined in all 4 layers)
  validateLayerSpecificUIKitRootComplete(entries, errors)

  if (errors.length > 0) {
    const msg =
      `Transform validation failed (${errors.length} error${errors.length === 1 ? '' : 's'}):\n` +
      errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')
    throw new Error(msg)
  }

  fillMissingLayerSpecificUIKitRootVars(rootVarsMap)

  // A property that reads the same on every layer is emitted once per mode instead of once per
  // (mode, layer); the layer blocks below supply the layer-agnostic brand vars it points at.
  const layerInvariant = collectLayerInvariantUIKitValues(rootVarsMap)
  for (const [rootName] of [...rootVarsMap]) {
    const canonical = rootLayerSpecificNameToCanonical(rootName)
    if (canonical == null || !layerInvariant.has(canonical)) continue
    rootVarsMap.delete(rootName)
  }
  for (const [canonical, perTheme] of layerInvariant) {
    for (const [theme, value] of perTheme) {
      rootVarsMap.set(layerlessRootName(canonical, theme), value)
    }
  }

  // 3. Build theme and theme+layer alias lists: genericName -> rootName (only aliases in blocks)
  const themeAliases = new Map<string, Array<{ genericName: string; rootName: string }>>()
  const themeLayerAliases = new Map<string, Array<{ genericName: string; rootName: string }>>()

  for (const entry of entries) {
    const { path } = entry
    if (isLayerSpecificUIKitPath(path)) {
      const layer = getLayerFromUIKitPath(path)
      if (layer == null) continue
      const canonicalName = pathToVarName(getCanonicalUIKitPath(path))
      for (const theme of ['light', 'dark'] as const) {
        const rootName = pathToRootVarNameLayerSpecificUIKit(path, theme)
        if (layerInvariant.has(canonicalName)) {
          // One alias in the theme block covers every layer.
          if (layer !== '0') continue
          if (!themeAliases.has(theme)) themeAliases.set(theme, [])
          themeAliases
            .get(theme)!
            .push({ genericName: canonicalName, rootName: layerlessRootName(canonicalName, theme) })
          continue
        }
        const key = `${theme}+layer-${layer}`
        if (!themeLayerAliases.has(key)) themeLayerAliases.set(key, [])
        themeLayerAliases.get(key)!.push({ genericName: canonicalName, rootName })
      }
      continue
    }

    if (themeDependent.has(path)) {
      for (const theme of ['light', 'dark'] as const) {
        if (!themeAliases.has(theme)) themeAliases.set(theme, [])
        themeAliases
          .get(theme)!
          .push({ genericName: pathToVarName(path), rootName: modeRootName(path, theme) })
      }
      continue
    }

    const scope = getScope(path)
    const scopeKey = getScopeKey(scope)
    const rootName = pathToVarName(path)
    const genericName = pathToScopedVarName(path, scope)

    if (scopeKey === 'root') continue
    if (scope !== 'root' && 'layer' in scope) {
      if (!themeLayerAliases.has(scopeKey)) themeLayerAliases.set(scopeKey, [])
      themeLayerAliases.get(scopeKey)!.push({ genericName, rootName })
    } else {
      if (!themeAliases.has(scopeKey)) themeAliases.set(scopeKey, [])
      themeAliases.get(scopeKey)!.push({ genericName, rootName })
    }
  }

  // Theme block: merge theme-only + layer-0 aliases (so "theme without layer" gets layer-0)
  for (const theme of ['light', 'dark'] as const) {
    const themeOnly = themeAliases.get(theme) ?? []
    const layer0 = themeLayerAliases.get(`${theme}+layer-0`) ?? []
    const merged = [...themeOnly, ...layer0]
    themeAliases.set(theme, merged)
  }

  const css =
    formatScopedCss(
      rootVarsMap,
      themeAliases,
      themeLayerAliases,
      rootVarsComments,
      getSourceJsonVersion(json),
    ) +
    renderComponentContracts(input.uikit) +
    renderBreakpointBlocks(breakpoints, allRootNames, errors)
  return [{ filename: FILENAME, contents: css }]
}

const BRAND_TYPOGRAPHY_VAR_PREFIX = PREFIX + 'brand_typography_'

/**
 * Collects typography types from root vars: each key like --recursica_brand_typography_<typeName>_<property>
 * is grouped by typeName. Returns a map of type name to list of { cssProp, varName } for building helper classes.
 */
function collectTypographyHelpers(
  rootVarsMap: Map<string, string>,
): Map<string, Array<{ cssProp: string; varName: string }>> {
  const byType = new Map<string, Array<{ cssProp: string; varName: string }>>()
  for (const varName of rootVarsMap.keys()) {
    if (!varName.startsWith(BRAND_TYPOGRAPHY_VAR_PREFIX)) continue
    const rest = varName.slice(BRAND_TYPOGRAPHY_VAR_PREFIX.length)
    const segments = rest.split('_')
    if (segments.length < 2) continue
    const property = segments[segments.length - 1]
    const cssProp = TYPOGRAPHY_JSON_TO_CSS_PROP[property]
    if (!cssProp) continue
    const typeName = segments.slice(0, -1).join('_')
    if (!byType.has(typeName)) byType.set(typeName, [])
    byType.get(typeName)!.push({ cssProp, varName })
  }
  return byType
}

/**
 * Builds the final CSS string: :root (all specific vars), then theme and theme+layer blocks (aliases only),
 * then typography helper classes. See docs/SCOPED_CSS_ARCHITECTURE.md.
 */
function formatScopedCss(
  rootVarsMap: Map<string, string>,
  themeAliases: Map<string, Array<{ genericName: string; rootName: string }>>,
  themeLayerAliases: Map<string, Array<{ genericName: string; rootName: string }>>,
  rootVarsComments: Map<string, string>,
  jsonVersion: string,
): string {
  const buildDate = new Date().toUTCString()

  let css = `/*\n`
  css += ` * Recursica CSS Variables - Scoped\n`
  css += ` * Transform version: ${TRANSFORM_VERSION}\n`
  css += ` * Source JSON version: ${jsonVersion}\n`
  css += ` * Generated: ${buildDate}\n`
  css += ` *\n`
  css += ` * --- How to integrate this file ---\n`
  css += ` *\n`
  css += ` * 1. Set theme on the document root\n`
  css += ` *    Set data-recursica-theme="light" or data-recursica-theme="dark" on <html> (e.g. in a theme\n`
  css += ` *    provider). When only theme is set, layer 0 applies by default.\n`
  css += ` *\n`
  css += ` * 2. Set layer on an ancestor when needed\n`
  css += ` *    To use layers 1, 2, or 3, set data-recursica-layer="N" (N = 0, 1, 2, or 3) on a wrapper\n`
  css += ` *    element that contains the components that should use that layer. Descendants inherit that\n`
  css += ` *    layer's variables. A nested element with a different data-recursica-layer applies its layer\n`
  css += ` *    to its own descendants.\n`
  css += ` *\n`
  css += ` * 3. In your component CSS, use only generic variable names\n`
  css += ` *    Generic names have no theme or layer in the name. They are the only names your components\n`
  css += ` *    should reference.\n`
  css += ` *\n`
  css += ` *    Use (generic; correct):\n`
  css += ` *      var(--recursica_ui-kit_components_button_properties_colors_background-color)\n`
  css += ` *      var(--recursica_brand_layer_properties_surface)\n`
  css += ` *\n`
  css += ` *    Do not use (specific; wrong in component CSS):\n`
  css += ` *      var(--recursica_ui-kit_modes_light_layer_0_...)\n`
  css += ` *      var(--recursica_brand_modes_light_layers_layer-0_...)\n`
  css += ` *\n`
  css += ` *    The correct value for the generic name is set by the theme and layer of the element's\n`
  css += ` *    ancestors. Your component does not need to know theme or layer; it just uses the generic\n`
  css += ` *    name and inherits the right value.\n`
  css += ` *\n`
  css += ` * 4. Do not reference data-recursica-layer or data-recursica-theme in component selectors\n`
  css += ` *    Your component styles should not match on these attributes. Theme on root and layer on an\n`
  css += ` *    ancestor are enough; the cascade applies the right generic vars to your component.\n`
  css += ` *\n`
  css += ` * 5. Prefer ui-kit variables over brand layer variables in components\n`
  css += ` *    Use --recursica_ui-kit_* for component styling when a suitable token exists. Use\n`
  css += ` *    --recursica_brand_layer_* only when you need layer surface/border/elevation directly\n`
  css += ` *    (e.g. for a Layer container). That name follows the ancestor's layer. The numbered\n`
  css += ` *    form, --recursica_brand_layer_N_*, pins that one layer instead of following.\n`
  css += ` *\n`
  css += ` * 6. Optional: use typography helper classes for type styles\n`
  css += ` *    Classes like .recursica_brand_typography_h1 and .recursica_brand_typography_body apply the\n`
  css += ` *    full type definition (family, size, weight, line-height, etc.) from brand.typography.\n`
  css += ` *    Class names follow the path: brand.typography.<typeName>.\n`
  css += ` *\n`
  css += ` * 7. Variant Handling\n`
  css += ` *    When a token is defined as a variant reference (e.g. $type: "variant"), the exporter automatically\n`
  css += ` *    extracts all properties from the referenced variant and creates corresponding variables under the\n`
  css += ` *    active property's path. These aliased variables act as a pointer to the active variant's styles.\n`
  css += ` *    They are indicated in the CSS with a preceding comment indicating the variant reference.\n`
  css += ` *\n`
  css += ` * 8. Typography Expansion\n`
  css += ` *    When a token is a reference to a typography group (e.g. {brand.typography.h2}), the exporter\n`
  css += ` *    automatically expands the reference into individual variables for each property in the group\n`
  css += ` *    (e.g., font-family, font-weight). The base reference variable is safely discarded.\n`
  css += ` *\n`
  css += ` * 9. Native state (optional)\n`
  css += ` *    Where the browser already knows a state, the contract matches it as well as the data attribute, so\n`
  css += ` *    an adapter need not mirror it into data-recursica-*: aria-expanded (accordion-header), aria-selected\n`
  css += ` *    (tabs-item), and input:checked / :indeterminate (checkbox, radio-button, chip, switch). For the\n`
  css += ` *    input-based controls the data-recursica root must contain the native <input> as a descendant, at any\n`
  css += ` *    depth. A control whose root is a sibling of its input must keep setting the attribute.\n`
  css += ` *\n`
  css += ` * --- Importing this CSS into a component ---\n`
  css += ` * 1. Load this file once, globally, before your component styles (a <link>, or an import in your app entry).\n`
  css += ` * 2. Set data-recursica-theme on <html>. Set data-recursica-layer on a wrapper when you need layers 1 to 3.\n`
  css += ` * 3. Style the component with stable names only: --recursica_ui-kit_components_<component>_properties_<property>.\n`
  css += ` *    Never reference variant-specific names (…_variants_styles_solid_…) or theme/layer names (…_modes_…).\n`
  css += ` * 4. Where a component contract is emitted (see the "component contract" comment near the end of the file),\n`
  css += ` *    put these attributes on the component's root element so the stable names resolve:\n`
  css += ` *      data-recursica="<component>"           required; names the component\n`
  css += ` *      data-recursica-<axis>="<value>"        one per variant axis, e.g. -styles, -sizes, -content; set on every render\n`
  css += ` *      data-recursica-<state>                 present, with no value, while a state applies (e.g. -disabled)\n`
  css += ` * 5. There are no defaults: a missing or unknown axis attribute leaves that axis's names undefined, so always set\n`
  css += ` *    every axis. Some properties exist only in a state (e.g. Button opacity when disabled); give them a fallback value.\n`
  css += ` * 6. Map your disabled mechanism to data-recursica-disabled; do not rely on :disabled or aria-disabled for\n`
  css += ` *    Recursica values. Hover, focus and pressed treatments are global (see below), not per component.\n`
  css += ` * 7. The contract is emitted for every component that has variants (see docs/UIKIT_GENERATOR_DECISIONS.md).\n`
  css += ` * Full guide: docs/SCOPED_CSS_INTEGRATION_GUIDE.md in the Recursica Forge repo.\n`
  css += ` *\n`
  css += ` * --- Disabled state (implicit rule) ---\n`
  css += ` * The brand theme exposes a single disabled token: --recursica_brand_states_disabled (generic\n`
  css += ` * name; resolves per theme to an opacity value, e.g. from opacities_ghost). Use this for disabled\n`
  css += ` * styling when a component has no explicit disabled state variables: apply\n`
  css += ` * opacity: var(--recursica_brand_states_disabled) to the disabled component (e.g. :disabled or\n`
  css += ` * [aria-disabled="true"]). If a component has its own disabled state variables (e.g. ui-kit form\n`
  css += ` * components with disabled background, border, or text colors), use those tokens for the disabled\n`
  css += ` * look and do not apply the global opacity, since the design already defines the disabled state.\n`
  css += ` *\n`
  css += ` * --- Hover & Focus states (global, implicit rule) ---\n`
  css += ` * Hover and focus are GLOBAL — the same treatment applies to every interactive element, driven by\n`
  css += ` * the generic brand vars: --recursica_brand_states_hover_color / _hover_opacity (a color overlay)\n`
  css += ` * and --recursica_brand_states_focus_color / _focus_border-size / _focus_margin / _focus_blur (a\n`
  css += ` * focus "glow" ring). Apply, for any interactive element:\n`
  css += ` *   :hover -> background-image: linear-gradient(color-mix(in srgb,\n`
  css += ` *            var(--recursica_brand_states_hover_color) calc(var(--recursica_brand_states_hover_opacity) * 100%),\n`
  css += ` *            transparent), <same>);\n`
  css += ` *   :focus-visible -> outline: var(--recursica_brand_states_focus_border-size) solid var(--recursica_brand_states_focus_color);\n`
  css += ` *                     outline-offset: var(--recursica_brand_states_focus_margin);\n`
  css += ` *                     box-shadow: 0 0 var(--recursica_brand_states_focus_blur) var(--recursica_brand_states_focus_color);\n`
  css += ` * Components must NOT define their own per-component hover/focus colors.\n`
  css += ` *\n`
  css += ` * --- How this file is structured ---\n`
  css += ` * :root defines every variable with a specific (full-path) name so every reference resolves.\n`
  css += ` * Theme and theme+layer blocks ([data-recursica-theme="light"], [data-recursica-theme="light"][data-recursica-layer="1"], etc.)\n`
  css += ` * define only generic names. They alias to those root variables, except a layer-specific ui-kit\n`
  css += ` * value, which the theme+layer block holds itself. Components use the generic names; the block\n`
  css += ` * that matches the element (via theme and layer on ancestors) determines which value that\n`
  css += ` * generic name resolves to.\n`
  css += ` * At the end, typography helper classes (e.g. .recursica_brand_typography_h1, .recursica_brand_typography_body)\n`
  css += ` * are provided for each type in brand.typography. Apply one class to get the full type style.\n`
  css += ` * Class names follow the path: brand.typography.<typeName> → .recursica_brand_typography_<typeName>.\n`
  css += ` *\n`
  css += ` * --- WARNING ---\n`
  css += ` * This file is auto-generated. Do not modify it or override its variables in your app.\n`
  css += ` * Make changes in the Recursica JSON source and re-export.\n`
  css += ` */\n\n`

  // A layer-specific ui-kit value is only ever read through its alias in the matching theme+layer
  // block, so the block carries the value itself and no root variable is written for it. (A
  // reference declared once at root would resolve there, at layer 0, for every nested layer.)
  const layerSpecificValues = new Map<string, string>()
  for (const [name, value] of rootVarsMap) {
    if (LAYER_SPECIFIC_ROOT_PATTERN.test(name)) layerSpecificValues.set(name, value)
  }
  const aliasValue = (rootName: string) => layerSpecificValues.get(rootName) ?? `var(${rootName})`

  const rootVars = [...rootVarsMap.entries()]
    .filter(([name]) => !layerSpecificValues.has(name))
    .sort((a, b) => a[0].localeCompare(b[0]))
  css += `:root {\n`
  for (const [name, value] of rootVars) {
    const comment = rootVarsComments.get(name)
    if (comment) {
      css += `  /* ${comment} */\n`
    }
    css += `  ${name}: ${value};\n`
  }
  css += `}\n\n`

  for (const theme of ['light', 'dark'] as const) {
    const aliases = themeAliases.get(theme) ?? []
    if (aliases.length === 0) continue
    const sorted = [...aliases].sort((a, b) => a.genericName.localeCompare(b.genericName))
    // Layer 0 is the root's layer, so the theme block carries its layer-agnostic brand vars. An
    // element inside a layer block gets that block's values instead.
    const layer0 = (themeLayerAliases.get(`${theme}+layer-0`) ?? [])
      .map(({ genericName, rootName }) => ({
        name: toLayerAgnosticBrandVar(genericName),
        rootName,
      }))
      .filter((a): a is { name: string; rootName: string } => a.name != null)
      .sort((a, b) => a.name.localeCompare(b.name))
    css += `[data-recursica-theme="${theme}"] {\n`
    for (const { genericName, rootName } of sorted) {
      css += `  ${genericName}: ${aliasValue(rootName)};\n`
    }
    for (const { name, rootName } of layer0) {
      css += `  ${name}: ${aliasValue(rootName)};\n`
    }
    css += `}\n\n`
  }

  const themeLayerKeys = [...themeLayerAliases.keys()]
    .filter((k) => k.includes('+layer-'))
    .sort((a, b) => {
      const [, layerA] = a.split('+layer-')
      const [, layerB] = b.split('+layer-')
      const nA = parseInt(layerA ?? '', 10)
      const nB = parseInt(layerB ?? '', 10)
      if (!isNaN(nA) && !isNaN(nB)) return nA - nB
      return (layerA ?? '').localeCompare(layerB ?? '')
    })

  for (const key of themeLayerKeys) {
    const [theme, layerPart] = key.split('+layer-')
    const layer = layerPart ?? '0'
    const aliases = themeLayerAliases.get(key) ?? []
    if (aliases.length === 0) continue
    const sorted = [...aliases].sort((a, b) => a.genericName.localeCompare(b.genericName))
    // Layer-agnostic brand vars: the same values under a name with no layer number in it, so a
    // ui-kit property written once at root resolves to whichever layer it is used in.
    const agnostic = sorted
      .map(({ genericName, rootName }) => ({
        name: toLayerAgnosticBrandVar(genericName),
        rootName,
      }))
      .filter((a): a is { name: string; rootName: string } => a.name != null)
    css += `[data-recursica-theme="${theme}"][data-recursica-layer="${layer}"],\n[data-recursica-theme="${theme}"] [data-recursica-layer="${layer}"] {\n`
    for (const { genericName, rootName } of sorted) {
      css += `  ${genericName}: ${aliasValue(rootName)};\n`
    }
    for (const { name, rootName } of agnostic) {
      css += `  ${name}: var(${rootName});\n`
    }
    css += `}\n\n`
  }

  /* Typography helper classes (utils): one class per brand.typography type, following path naming. */
  const typographyHelpers = collectTypographyHelpers(rootVarsMap)
  if (typographyHelpers.size > 0) {
    const classPrefix = 'recursica_brand_typography_'
    css += `/* --- Typography helper classes ---\n`
    css += ` * One class per type in brand.typography. Apply the class to get the full type style\n`
    css += ` * (family, size, weight, line-height, etc.) from your design tokens. Class names follow\n`
    css += ` * the path: brand.typography.<typeName> → .recursica_brand_typography_<typeName>\n */\n\n`
    const sortedTypes = [...typographyHelpers.keys()].sort((a, b) => a.localeCompare(b))
    for (const typeName of sortedTypes) {
      const props = typographyHelpers.get(typeName)!
      const className = '.' + classPrefix + typeName
      css += `/* Typography style "${typeName}" (brand.typography.${typeName}): applies full type definition.\n`
      css += ` * Generated so you can use one class instead of referencing each variable separately. */\n`
      css += `${className} {\n`
      for (const { cssProp, varName } of props.sort((a, b) => a.cssProp.localeCompare(b.cssProp))) {
        css += `  ${cssProp}: var(${varName});\n`
      }
      css += `}\n\n`
    }
  }

  return css
}
