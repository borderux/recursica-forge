/**
 * Recursica JSON Transform - Specific CSS
 *
 * Self-contained transform: takes tokens, brand, uikit JSON and produces
 * recursica_variables_specific.css. No imports from the project.
 * Portable to other projects or standalone npm package.
 *
 * See docs/EXPORT_PIPELINE_REFACTOR_PLAN.md for design principles and approach.
 *
 * Approach:
 * - Traverse JSON, collect path/value pairs
 * - Path → var name: --recursica_ + segments joined by underscore
 * - Refs {path.to.x} → var(--recursica_path_to_x), no resolution
 * - Validate refs and values; throw with all errors if invalid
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

const FILENAME = 'recursica_variables_specific.css'
const PREFIX = '--recursica_'
const TRANSFORM_VERSION = '1.4.0'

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

/**
 * Converts a JSON path to a CSS variable name.
 * Underscores in key names are escaped as __ to avoid ambiguity with segment separators.
 * @param path - Dot-separated path (e.g. tokens.colors.scale-02.500 or ui-kit.globals.label_field_gap)
 * @returns CSS var name (e.g. --recursica_tokens_colors_scale-02_500)
 */
function pathToVarName(path: string): string {
  const segments = path.split('.').filter(Boolean)
  if (segments.length === 0) return ''
  const escaped = segments.map((seg) => seg.replace(/_/g, '__'))
  return PREFIX + escaped.join('_')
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
 * Handles palettes.black/white, palettes.neutral.default, etc.
 * @param refPath - The reference path from the JSON
 * @param currentPath - Path where the ref appears (used to infer theme)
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
      if (afterBrand === 'palettes.black' || afterBrand === 'palettes.white') {
        expanded = `brand.modes.${theme}.palettes.core-colors.${afterBrand.replace('palettes.', '')}.tone`
      }
      return expanded
    }
  }
  return refPath
}

/**
 * Returns candidate paths for alias resolution (e.g. tokens.size.X → tokens.sizes.X,
 * brand.typography.h3.font-family → brand.typography.h3.fontFamily).
 * Used when validating refs: refs may use kebab-case while JSON uses camelCase.
 * @param path - The reference path to resolve
 * @returns Array of candidate paths to check against emitted vars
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
  const m = path.match(/^brand\.modes\.(light|dark)\.palettes\.(black|white)$/)
  if (m) candidates.push(`brand.modes.${m[1]}.palettes.core-colors.${m[2]}.tone`)
  const coreBlackWhiteShort = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.core-(black|white)$/,
  )
  if (coreBlackWhiteShort)
    candidates.push(
      `brand.modes.${coreBlackWhiteShort[1]}.palettes.core-colors.${coreBlackWhiteShort[2]}.tone`,
    )
  const coreBlackWhite = path.match(
    /^brand\.modes\.(light|dark)\.palettes\.core-colors\.(black|white)$/,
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

/**
 * Formats a value for CSS output. Validates refs (must target existing vars) and values.
 * Pushes validation errors to the errors array.
 * @param val - The value (ref, hex, number, dimension, array, etc.)
 * @param currentPath - JSON path where this value appears (for error reporting)
 * @param allVarNames - Set of all emitted var names (for ref validation)
 * @param errors - Accumulator for validation errors
 * @returns CSS-formatted string, or null for null/undefined
 */
/**
 * Returns a type-appropriate CSS fallback when the token $value is null.
 * Kept in sync with recursicaJsonTransformScoped.ts.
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

function formatValue(
  val: unknown,
  currentPath: string,
  allVarNames: Set<string>,
  errors: TransformError[],
): string | null {
  if (val == null) return null

  if (isRef(val)) {
    const refPath = extractRefPath(val)
    const expanded = expandRefPath(refPath, currentPath)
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
      return `var(${varName})`
    }
    return `var(${pathToVarName(resolved)})`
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
      const expanded = expandRefPath(refPath, currentPath)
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
      return `var(${pathToVarName(resolved || expanded)})`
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

/**
 * Recursively collects path/value pairs from the JSON structure.
 * Handles $value wrappers, nested objects (e.g. typography with fontFamily, fontSize),
 * leaf primitives, and dimension objects {value, unit}.
 * @param obj - Current node in the JSON tree
 * @param pathPrefix - Accumulated path so far (e.g. brand.typography.h3)
 * @param out - Accumulator for collected {path, value, type?} entries
 */
type FlatEntry = { path: string; value: unknown; type?: string; comment?: string }

function collectVars(obj: unknown, pathPrefix: string, out: FlatEntry[]): void {
  if (obj == null) return

  // Leaf values from recursing into $value children (e.g. typography.fontFamily)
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
 * Flattens the input JSON into path/value entries. Handles nested structure
 * (tokens.tokens, brand.brand, uikit['ui-kit']), elevation composites, and dark layer-0 aliases.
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
 * Dark theme layer-0 uses color/hover-color but ui-kit expects tone/on-tone/tone-hover/on-tone-hover.
 * Adds synthetic entries so dark layer-0 emits the same semantic names as light.
 */
function injectDarkLayer0InteractiveAliases(out: FlatEntry[]): void {
  const paths = new Set(out.map((e) => e.path))
  const base = 'brand.modes.dark.layers.layer-0.elements.interactive'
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
    out.push({ path: `${base}.on-tone`, value: '{brand.palettes.core-colors.interactive.on-tone}' })
  }
}

/**
 * Injects composite box-shadow vars for each elevation in brand.modes.{light,dark}.elevations.
 * The composite is built from var refs to the part vars (x, y, blur, spread, color), so consumers
 * can override individual parts. Parts are collected by normal traversal; we add the composite.
 */
function injectElevationComposites(brand: Record<string, unknown>, out: FlatEntry[]): void {
  const modes = brand?.modes as Record<string, unknown> | undefined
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
      const composite = `var(${pathToVarName(`${basePath}.x`)}) var(${pathToVarName(`${basePath}.y`)}) var(${pathToVarName(`${basePath}.blur`)}) var(${pathToVarName(`${basePath}.spread`)}) var(${pathToVarName(`${basePath}.color`)})`
      out.push({ path: basePath, value: composite })
    }
  }
}

/**
 * A token with `$value: null` has no value to emit: `null` means "no declaration", not "some
 * empty value". Colours keep a type fallback (`transparent`) because a layer-specific ui-kit var
 * must exist for every layer, but a null **string** token has no such requirement and no sensible
 * literal stand-in — `""` is not a valid value for any CSS property.
 *
 * `tokens.font.cases.original` is the one in practice: CSS has no keyword for "render the text as
 * authored". Rather than omit the declaration, emit the CSS-wide keyword `unset`: a custom
 * property declared `unset` at `:root` resolves to the guaranteed-invalid value (nothing to
 * inherit from at the root), and any `var()` reference to a guaranteed-invalid value makes the
 * *consuming* declaration invalid at computed-value time — falling back to inherit (inherited
 * properties, e.g. text-transform) or initial (non-inherited). That's the same end result as
 * omitting the declaration, but every var in the alias chain stays declared and wireable instead
 * of vanishing along with it (see docs/UPDATING_THEME_FILES.md). Note this is about the *value*,
 * not the property: `tokens.font.decorations.none` holds the real keyword `none`
 * (`text-decoration: none` is a meaningful declaration) and is emitted like any other value.
 */
function isNullStringToken(value: unknown, tokenType: string | undefined): boolean {
  return value == null && tokenType === 'string'
}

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
  allVarNames: Set<string>,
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
        let formatted = formatValue(value, path, allVarNames, errors)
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
 * Transforms tokens, brand, and uikit JSON into specific CSS variables.
 * All vars emitted on :root. Throws if validation fails (invalid refs, bad values).
 */
export function recursicaJsonTransform(json: RecursicaJsonInput): ExportFile[] {
  const errors: TransformError[] = []
  // Split the optional breakpoint groups off first so the base output is unchanged by their
  // presence; they are rendered as media blocks after the base CSS is built.
  // Accept the collapsed layer form as well as the written-out one.
  const input: RecursicaJsonInput = { ...json, uikit: expandUIKitLayers(json.uikit) }
  const { base: baseJson, breakpoints } = extractBreakpoints(input, errors)
  const entries = flattenInput(baseJson)
  const allVarNames = new Set(entries.map((e) => pathToVarName(e.path)))
  const varMap: Array<{ name: string; value: string; comment?: string }> = []

  for (const entry of entries) {
    const { path, value, type: tokenType, comment } = entry
    // Handle $type: "variant" — extract variant name from brace reference path
    // e.g. {ui-kit.components.button.variants.styles.solid} → "solid"
    if (tokenType === 'variant' && typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        const inner = trimmed.slice(1, -1).trim()
        const lastSegment = inner.split('.').pop() || inner
        varMap.push({ name: pathToVarName(path), value: `"${lastSegment}"`, comment })
        continue
      }
    }
    if (isNullStringToken(value, tokenType)) {
      varMap.push({ name: pathToVarName(path), value: 'unset', comment })
      continue
    }
    let formatted = formatValue(value, path, allVarNames, errors)
    if (formatted == null) formatted = fallbackForNullByType(tokenType)
    if (formatted != null) {
      varMap.push({ name: pathToVarName(path), value: formatted, comment })
    }
  }

  if (errors.length > 0) {
    const msg =
      `Transform validation failed (${errors.length} error${errors.length === 1 ? '' : 's'}):\n` +
      errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')
    throw new Error(msg)
  }

  const sorted = varMap.sort((a, b) => a.name.localeCompare(b.name))
  const css =
    formatCss(sorted, getSourceJsonVersion(json)) +
    renderBreakpointBlocks(breakpoints, allVarNames, errors)
  return [{ filename: FILENAME, contents: css }]
}

/**
 * Builds the final CSS string with header and :root block.
 */
function formatCss(
  vars: Array<{ name: string; value: string; comment?: string }>,
  jsonVersion: string,
): string {
  const buildDate = new Date().toUTCString()
  let css = `/*\n`
  css += ` * Recursica CSS Variables - Specific\n`
  css += ` * Transform version: ${TRANSFORM_VERSION}\n`
  css += ` * Source JSON version: ${jsonVersion}\n`
  css += ` * Generated: ${buildDate}\n`
  css += ` *\n`
  css += ` * About Recursica:\n`
  css += ` * Recursica is a design token system that manages variables across three layers: tokens (primitives),\n`
  css += ` * brand (modes, palettes, layers), and ui-kit (component-level styles). Variables have semantic\n`
  css += ` * meaning—tokens define raw values, brand applies theming and layering, ui-kit exposes component\n`
  css += ` * properties. Use the variables as intended for consistent theming and easy updates.\n`
  css += ` *\n`
  css += ` * Multi-layer approach:\n`
  css += ` * - Tokens: Primitive values (colors, sizes, typography). Foundation layer.\n`
  css += ` * - Brand: Applies tokens to modes (light/dark), palettes, and elevation layers (0-3).\n`
  css += ` * - UI-kit: Component-specific variables that reference brand; abstract surface, text, border colors.\n`
  css += ` *\n`
  css += ` * Format: All variables are on :root. Include this file and apply via CSS custom properties.\n`
  css += ` *\n`
  css += ` * Usage in your components:\n`
  css += ` * - Reference ui-kit variables (--recursica_ui-kit_*) in your component styles\n`
  css += ` * - Avoid referencing brand layer variables (--recursica_brand_modes_*_layers_*) directly; ui-kit abstracts these\n`
  css += ` * - ui-kit variables never reference tokens directly; they go through brand for theming\n`
  css += ` *\n`
  css += ` * Variant Handling:\n`
  css += ` * When a token is defined as a variant reference (e.g. $type: "variant"), the exporter automatically\n`
  css += ` * extracts all properties from the referenced variant and creates corresponding variables under the\n`
  css += ` * active property's path. These aliased variables act as a pointer to the active variant's styles.\n`
  css += ` * They are indicated in the CSS with a preceding comment indicating the variant reference.\n`
  css += ` *\n`
  css += ` * Typography Expansion:\n`
  css += ` * When a token is a reference to a typography group (e.g. {brand.typography.h2}), the exporter\n`
  css += ` * automatically expands the reference into individual variables for each property in the group\n`
  css += ` * (e.g., font-family, font-weight). The base reference variable is safely discarded.\n`
  css += ` *\n`
  css += ` * Disabled state (implicit rule):\n`
  css += ` * The brand theme exposes a disabled token per theme (e.g. --recursica_brand_modes_light_states_disabled,\n`
  css += ` * --recursica_brand_modes_dark_states_disabled), an opacity value for implicit disabled styling.\n`
  css += ` * When a component has no explicit disabled state variables, apply\n`
  css += ` * opacity: var(--recursica_brand_modes_<theme>_states_disabled) to the disabled component\n`
  css += ` * (e.g. :disabled or [aria-disabled="true"]). If a component has its own disabled state variables\n`
  css += ` * (e.g. ui-kit form components with disabled background, border, or text colors), use those tokens\n`
  css += ` * for the disabled look and do not apply the global opacity.\n`
  css += ` *\n`
  css += ` * Hover & Focus states (global, implicit rule):\n`
  css += ` * Hover and focus are GLOBAL states — the same treatment applies to every interactive element,\n`
  css += ` * driven by brand vars (per theme): states_hover_color/states_hover_opacity (a color overlay) and\n`
  css += ` * states_focus_color / states_focus_border-size / states_focus_margin / states_focus_blur (a focus\n`
  css += ` * "glow" ring). Apply, for any interactive element:\n`
  css += ` *   :hover  -> background-image: linear-gradient(color-mix(in srgb, var(..states_hover_color)\n`
  css += ` *             calc(var(..states_hover_opacity) * 100%), transparent), <same>);\n`
  css += ` *   :focus-visible -> outline: var(..states_focus_border-size) solid var(..states_focus_color);\n`
  css += ` *                     outline-offset: var(..states_focus_margin);\n`
  css += ` *                     box-shadow: 0 0 var(..states_focus_blur) var(..states_focus_color);\n`
  css += ` * Components must NOT define their own per-component hover/focus colors.\n`
  css += ` *\n`
  css += ` * WARNING: This CSS is auto-generated from Recursica JSON files (tokens, brand, ui-kit).\n`
  css += ` * NEVER modify this file directly or override its variables in your app. Doing so breaks\n`
  css += ` * Recursica's ability to manage variables and styles. Make changes in the JSON source and re-export.\n`
  css += ` */\n\n`
  css += `:root {\n`
  for (const { name, value, comment } of vars) {
    if (comment) {
      css += `  /* ${comment} */\n`
    }
    css += `  ${name}: ${value};\n`
  }
  css += `}\n`
  return css
}
