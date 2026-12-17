/**
 * Grid and type-style helpers for the Type & Breakpoints page, kept out of the page module so
 * it exports only its component.
 */

import { brandRoot } from '../../core/types/brand'
import {
  getJsonPath,
  isDtcgToken,
  isJsonObject,
  objectAt,
  type JsonObject,
  type JsonValue,
} from '../../core/types/json'
import { TYPE_PROPS, overrideRef, type TypeProp } from './breakpointTypography'

export const DEFAULT_GRID = 'default'
export const LEGACY_GUTTER = 'gutter'
/** A width at or above this reads as wider than the base grid, so it applies from there up. */
export const DESKTOP_WIDTH = 1280

export type SizeToken = { ref: string; key: string; px: number }
export type Grid = {
  name: string
  /** Applies below this width. Null on the base grid and on an 'up' breakpoint. */
  maxWidth: number | null
  /** Applies from this width up. Null on the base grid and on a 'down' breakpoint. */
  minWidth: number | null
  columns: number
  rowGutter: string
  columnGutter: string
  margin: string
}

/** A breakpoint's range as plain numbers; an open end reads as 0 or Infinity. */
const rangeOf = (g: Grid): [number, number] => [
  g.minWidth ?? 0,
  g.maxWidth ?? Number.POSITIVE_INFINITY,
]

/**
 * A breakpoint is defined by one width: its edge. Below the base grid that edge is a ceiling, above
 * it a floor. The missing bound is imputed from the neighbouring breakpoints, which is what keeps
 * the ranges unique — there is no way to express an overlap.
 */
export const edgeOf = (g: Grid): number | null => g.maxWidth ?? g.minWidth ?? null

/**
 * Rewrites every breakpoint's imputed bound so the ladder stays contiguous: the narrowest starts at
 * 0, each next one starts just past the one below it, and a breakpoint above the base has no
 * ceiling at all. Run after any edge changes.
 */
export function imputeRanges(brand: JsonObject): void {
  const group = objectAt(brand, 'layout-grids')
  if (!group) return
  const entries = Object.keys(group)
    .filter((k) => !k.startsWith('$') && k !== DEFAULT_GRID)
    .flatMap((name) => {
      const node = objectAt(group, name)
      return node ? [{ name, node }] : []
    })

  const ceilings = entries
    .filter((e) => e.node['max-width'] != null)
    .map((e) => ({ ...e, edge: numOrNull(e.node['max-width']) ?? 0 }))
    .sort((a, b) => a.edge - b.edge)

  let floor = 0
  for (const entry of ceilings) {
    if (floor > 0) entry.node['min-width'] = { $type: 'number', $value: floor }
    else delete entry.node['min-width']
    floor = entry.edge + 1
  }

  // Anything above the base keeps its floor as its edge and stays open-ended.
  for (const entry of entries) {
    if (entry.node['max-width'] == null) delete entry.node['max-width']
  }
}

/** How far a breakpoint's edge may move before it would pass a neighbour's. */
export function limitsFor(grids: Grid[], name: string): { floor: number; ceiling: number } {
  const own = grids.find((g) => g.name === name)
  const ownEdge = own ? edgeOf(own) : null
  if (ownEdge == null) return { floor: 0, ceiling: Number.POSITIVE_INFINITY }
  let floor = 0
  let ceiling = Number.POSITIVE_INFINITY
  for (const other of grids) {
    if (other.name === name || other.name === DEFAULT_GRID) continue
    const edge = edgeOf(other)
    if (edge == null) continue
    if (edge < ownEdge) floor = Math.max(floor, edge + 1)
    if (edge > ownEdge) ceiling = Math.min(ceiling, edge - 1)
  }
  return { floor, ceiling }
}

/** The breakpoint whose range already covers this width, if any. */
export const coveringRange = (grids: Grid[], width: number, exclude?: string): Grid | undefined =>
  grids.find((g) => {
    if (g.name === DEFAULT_GRID || g.name === exclude) return false
    const [from, to] = rangeOf(g)
    return width >= from && width <= to
  })

/** How a breakpoint's range reads on its tab. */
export const rangeLabel = (g: Grid): string => {
  if (g.minWidth != null && g.maxWidth != null) return `${g.minWidth}–${g.maxWidth}px`
  if (g.maxWidth != null) return `≤${g.maxWidth}px`
  if (g.minWidth != null) return `≥${g.minWidth}px`
  return ''
}

/** Where a grid sits relative to the base: below it, the base itself, or above it. */
const directionOf = (g: Grid): 'down' | 'base' | 'up' =>
  g.name === DEFAULT_GRID ? 'base' : g.maxWidth != null ? 'down' : 'up'

type Node = JsonValue | undefined

const unwrap = (node: Node) => (isDtcgToken(node) ? node.$value : node)
const numOf = (node: Node, fallback: number) => {
  const n = Number(unwrap(node))
  return Number.isFinite(n) ? n : fallback
}
const numOrNull = (node: Node) => {
  const n = Number(unwrap(node))
  return Number.isFinite(n) ? n : null
}
const refOf = (node: Node) => {
  const value = unwrap(node)
  return typeof value === 'string' ? value : ''
}

/** The spacing scale gutters and margins sit on, smallest first. */
export function readSizeScale(tokensJson: Node): SizeToken[] {
  const sizes = objectAt(tokensJson, 'tokens', 'sizes') ?? objectAt(tokensJson, 'sizes') ?? {}
  return Object.keys(sizes)
    .filter((k) => !k.startsWith('$'))
    .map((key) => {
      const raw = unwrap(sizes[key])
      const px = isJsonObject(raw) && 'value' in raw ? Number(raw.value) : Number(raw)
      return { ref: `{tokens.sizes.${key}}`, key, px: Number.isFinite(px) ? px : 0 }
    })
    .sort((a, b) => a.px - b.px)
}

export function readGrids(themeJson: Node): Grid[] {
  const group = objectAt(brandRoot(themeJson), 'layout-grids') ?? {}
  const grids: Grid[] = Object.keys(group)
    .filter((k) => !k.startsWith('$'))
    .map((name) => {
      const g = objectAt(group, name) ?? {}
      const legacy = refOf(g[LEGACY_GUTTER])
      const base = name === DEFAULT_GRID
      return {
        name,
        maxWidth: base ? null : numOrNull(g['max-width']),
        minWidth: base ? null : numOrNull(g['min-width']),
        columns: numOf(g.columns, 6),
        rowGutter: refOf(g['row-gutter']) || legacy,
        columnGutter: refOf(g['column-gutter']) || legacy,
        margin: refOf(g.margin),
      }
    })
  // Narrow breakpoints, then the base grid, then wide ones — the base always sits in the middle.
  const rank = (g: Grid) => (directionOf(g) === 'down' ? -1 : directionOf(g) === 'base' ? 0 : 1)
  return grids.sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b)
    return (a.maxWidth ?? a.minWidth ?? 0) - (b.maxWidth ?? b.minWidth ?? 0) // by ceiling, else floor
  })
}

export const SAMPLE_KEY = 'recursica_type_sample_text'
export const DEFAULT_SAMPLE =
  'The quick onyx goblin jumps over the lazy dwarf, executing a superb and swift maneuver with extraordinary zeal.'

export function readSampleText(): string {
  try {
    return localStorage.getItem(SAMPLE_KEY) || DEFAULT_SAMPLE
  } catch {
    return DEFAULT_SAMPLE
  }
}

export type Style = { key: string; label: string; prefix: string; tag: string }

/** Where a custom style records the element it is applied to. */
export const ELEMENT_EXT = 'com.recursica.element'

/** The semantic elements a type style can be applied to. */
export const ELEMENT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'h1', label: 'Heading 1 (h1)' },
  { value: 'h2', label: 'Heading 2 (h2)' },
  { value: 'h3', label: 'Heading 3 (h3)' },
  { value: 'h4', label: 'Heading 4 (h4)' },
  { value: 'h5', label: 'Heading 5 (h5)' },
  { value: 'h6', label: 'Heading 6 (h6)' },
  { value: 'p', label: 'Paragraph (p)' },
  { value: 'caption', label: 'Caption (caption)' },
]

/** Labels, heading tags and reading order for the styles a brand ships with. */
/**
 * `tag` is what the sample renders as; `element` is the semantic element the style is applied to.
 * They differ where an element cannot stand on its own — a <caption> outside a table is invalid.
 */
export const KNOWN: Record<string, { label: string; tag: string; element?: string }> = {
  h1: { label: 'H1', tag: 'h1' },
  h2: { label: 'H2', tag: 'h2' },
  h3: { label: 'H3', tag: 'h3' },
  h4: { label: 'H4', tag: 'h4' },
  h5: { label: 'H5', tag: 'h5' },
  h6: { label: 'H6', tag: 'h6' },
  body: { label: 'Body (p)', tag: 'p', element: 'p' },
  caption: { label: 'Caption (caption)', tag: 'p', element: 'caption' },
  overline: { label: 'Overline', tag: 'p' },
}
const KNOWN_ORDER = Object.keys(KNOWN)

/** The key a typed name becomes. */
export const slugOf = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')

const titleCase = (key: string) =>
  key.replace(/[-_]+/g, ' ').replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1))

/** The element a custom style records in its `$extensions`, if any. */
const elementOf = (style: Node): string | undefined => {
  const element = getJsonPath(style, ['$extensions', ELEMENT_EXT, 'element'])
  return typeof element === 'string' ? element : undefined
}

/** The brand's own typography styles, known ones first, anything custom after. */
export function readStyles(themeJson: Node): Style[] {
  const typography = objectAt(brandRoot(themeJson), 'typography') ?? {}
  return Object.keys(typography)
    .filter((k) => !k.startsWith('$'))
    .map((key) => ({
      key,
      label: KNOWN[key]?.label ?? titleCase(key),
      prefix: key,
      tag: KNOWN[key]?.tag ?? elementOf(typography[key]) ?? 'p',
    }))
    .sort((a, b) => {
      const ai = KNOWN_ORDER.indexOf(a.key)
      const bi = KNOWN_ORDER.indexOf(b.key)
      if (ai === -1 && bi === -1) return a.key.localeCompare(b.key)
      if (ai === -1) return 1
      if (bi === -1) return -1
      return ai - bi
    })
}

/** `{tokens.font.sizes.4xl}` → `var(--recursica_tokens_font_sizes_4xl)`. */
const refToVar = (ref: string) =>
  `var(--recursica_${ref
    .replace(/^\{|\}$/g, '')
    .split('.')
    .join('_')})`

/** Which CSS property each typography sub-property drives. */
type TypeCssProp =
  | 'fontFamily'
  | 'fontSize'
  | 'fontWeight'
  | 'letterSpacing'
  | 'lineHeight'
  | 'fontStyle'
  | 'textDecoration'
  | 'textTransform'
const CSS_PROP: Record<TypeProp, TypeCssProp> = {
  fontFamily: 'fontFamily',
  fontSize: 'fontSize',
  fontWeight: 'fontWeight',
  letterSpacing: 'letterSpacing',
  lineHeight: 'lineHeight',
  fontStyle: 'fontStyle',
  textDecoration: 'textDecoration',
  textCase: 'textTransform',
}

/**
 * The style a sample renders with: the base type vars, then whatever this breakpoint overrides
 * pointed straight at its token. Reading the override here rather than re-declaring the base var
 * keeps the preview from changing type everywhere else in the app.
 */
export const styleOf = (
  prefix: string,
  opts?: { themeJson?: Node; breakpoint?: string; styleKey?: string },
): React.CSSProperties => {
  const base: React.CSSProperties = {
    fontFamily: `var(--recursica_brand_typography_${prefix}-font-family)`,
    fontSize: `var(--recursica_brand_typography_${prefix}-font-size, 16px)`,
    fontWeight: `var(--recursica_brand_typography_${prefix}-font-weight, 400)`,
    fontStyle: `var(--recursica_brand_typography_${prefix}-font-style, normal)`,
    letterSpacing: `var(--recursica_brand_typography_${prefix}-font-letter-spacing, 0)`,
    lineHeight: `var(--recursica_brand_typography_${prefix}-line-height, normal)`,
    textDecoration: `var(--recursica_brand_typography_${prefix}-text-decoration, none)`,
    textTransform: `var(--recursica_brand_typography_${prefix}-text-transform, none)`,
    margin: 0,
  }
  const { themeJson, breakpoint, styleKey } = opts ?? {}
  if (!themeJson || !breakpoint || !styleKey || breakpoint === DEFAULT_GRID) return base
  for (const p of TYPE_PROPS) {
    const ref = overrideRef(themeJson, breakpoint, styleKey, p.key)
    if (ref) base[CSS_PROP[p.key]] = refToVar(ref)
  }
  return base
}
