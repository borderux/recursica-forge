/**
 * JSON Migration Utility for Imported Files
 *
 * Upgrades older JSON exports to the current (2.x) DTCG structure so that files
 * authored against an earlier (1.x) structure can still be imported cleanly.
 *
 * Two layers run in order:
 *   1. String rules (MIGRATION_RULES) — rewrite reference strings in place
 *      (e.g. renamed token paths). Applied to every file, recursively.
 *   2. Structural migrations (migrateBrandTo2x / migrateUikitTo2x) — reshape the
 *      object graph for a specific file type (e.g. brand `states`, uikit globals).
 *
 * All structural migrations are STRUCTURE-DRIVEN and IDEMPOTENT: they detect the
 * old shape and only transform when it is present. This is deliberate — the
 * `$extensions.recursica.metadata.version` marker is unreliable (exports stamp it
 * with the app's package version, not the structure version), so we never trust
 * the marker to decide whether to migrate. Re-importing an already-2.x file is a
 * no-op.
 *
 * ── 1.x → 2.x structural deltas ─────────────────────────────────────────────
 *  brand.modes.<mode>.states:
 *    - `hover` was a bare opacity number → becomes `{ color, opacity }`
 *      (the old number is preserved as `opacity`; `color` gets the 2.x default).
 *    - `focus` (glow) and `link` (hover text treatment) are NEW → added with 2.x
 *      defaults if absent. Hover & focus are GLOBAL in 2.x (see StatesPage).
 *  ui-kit:
 *    - globals.form.field.colors.`border-error` → `error-border-color`
 *      (both the key and every reference to it).
 *    - per-component `states.hover` / `states.focus` / `states.visited-hover` are
 *      removed (these interaction states are global in 2.x); emptied `states` /
 *      `variants` containers are then pruned.
 */

import uikitTemplate from '../../../recursica_ui-kit.json'
import { expandLayers } from '../uikit/expandLayers'
import { sanitizeGoogleFontsUrl } from '../../modules/type/fontUtils'
import { getJsonPath, isJsonObject, objectAt, type JsonObject, type JsonValue } from '../types/json'

const TARGET_STRUCTURE_VERSION = '2.2.0'

export interface MigrationRule {
  description: string
  // Regex to match string values like references (e.g. "{tokens.opacity.mist}")
  stringReplacement?: {
    pattern: RegExp
    replacement: string | ((substring: string, ...args: unknown[]) => string)
  }
}

export const MIGRATION_RULES: MigrationRule[] = [
  {
    description: 'Migrate tokens.opacity to tokens.opacities',
    stringReplacement: {
      pattern: /\{tokens\.opacity\./g,
      replacement: '{tokens.opacities.',
    },
  },
  {
    description: 'Migrate tokens.size to tokens.sizes',
    stringReplacement: {
      pattern: /\{tokens\.size\./g,
      replacement: '{tokens.sizes.',
    },
  },
  {
    description: 'Migrate tokens.color to tokens.colors',
    stringReplacement: {
      pattern: /\{tokens\.color\./g,
      replacement: '{tokens.colors.',
    },
  },
  {
    description:
      'Migrate underscore separated colors to dot separated (scale-01_100 -> scale-01.100)',
    stringReplacement: {
      pattern: /\{tokens\.colors\.(scale-\d{2})_(\d{2,4})\}/g,
      replacement: '{tokens.colors.$1.$2}',
    },
  },
  {
    description: 'Migrate underscore separated brand colors to dot separated',
    stringReplacement: {
      pattern:
        /\{brand\.palettes\.(core-colors|neutral|accent|success|warning|alert|info)_(.+?)\}/g,
      replacement: '{brand.palettes.$1.$2}',
    },
  },
  {
    // The brand's per-mode container was renamed `themes` → `modes`: it holds light/dark, which
    // are modes, and the old name collided with the notion of a whole theme (a brand + ui-kit
    // pair). Every export published before the rename carries the old path, in brand refs and in
    // ui-kit refs that point back at the brand, so this rule applies to every file type.
    description: 'Migrate brand.themes to brand.modes',
    stringReplacement: {
      pattern: /\{brand\.themes\./g,
      replacement: '{brand.modes.',
    },
  },
  {
    // Same rename, for values where a raw CSS variable leaked into the JSON instead of a ref.
    description: 'Migrate brand/ui-kit _themes_ CSS variable segment to _modes_',
    stringReplacement: {
      pattern: /--recursica_(brand|ui-kit)_themes_/g,
      replacement: '--recursica_$1_modes_',
    },
  },
  // Catch flat css variables and convert them back to DTCG refs
  {
    description: 'Convert raw CSS variable injections back to DTCG refs',
    stringReplacement: {
      pattern: /^var\(--recursica_tokens_opacity_(.+?)\)$/g,
      replacement: '{tokens.opacities.$1}',
    },
  },
  {
    description: 'Convert raw CSS variable injections back to DTCG refs (sizes)',
    stringReplacement: {
      pattern: /^var\(--recursica_tokens_sizes_(.+?)\)$/g,
      replacement: '{tokens.sizes.$1}',
    },
  },
  {
    // 1.x → 2.x: the form-field error border global was renamed to follow the
    // state-first `{state}-{property}` pattern (matches disabled-border-color).
    description: 'Rename form-field border-error reference to error-border-color',
    stringReplacement: {
      pattern: /\{ui-kit\.globals\.form\.field\.colors\.border-error\}/g,
      replacement: '{ui-kit.globals.form.field.colors.error-border-color}',
    },
  },
  // 1.x → 2.x: form-field colour globals gained the `-color` suffix. References in
  // carried-over component values must be repointed to the renamed globals.
  {
    description: 'Rename form-field background reference to background-color',
    stringReplacement: {
      pattern: /\{ui-kit\.globals\.form\.field\.colors\.background\}/g,
      replacement: '{ui-kit.globals.form.field.colors.background-color}',
    },
  },
  {
    description: 'Rename form-field background-read-only reference',
    stringReplacement: {
      pattern: /\{ui-kit\.globals\.form\.field\.colors\.background-read-only\}/g,
      replacement: '{ui-kit.globals.form.field.colors.background-color-read-only}',
    },
  },
  {
    description: 'Rename form-field border reference to border-color',
    stringReplacement: {
      pattern: /\{ui-kit\.globals\.form\.field\.colors\.border\}/g,
      replacement: '{ui-kit.globals.form.field.colors.border-color}',
    },
  },
  {
    description: 'Rename form-field icon reference to icon-color',
    stringReplacement: {
      pattern: /\{ui-kit\.globals\.form\.field\.colors\.icon\}/g,
      replacement: '{ui-kit.globals.form.field.colors.icon-color}',
    },
  },
  {
    description: 'Rename form-field disabled-background reference',
    stringReplacement: {
      pattern: /\{ui-kit\.globals\.form\.field\.colors\.disabled-background\}/g,
      replacement: '{ui-kit.globals.form.field.colors.disabled-background-color}',
    },
  },
]

/**
 * Deep clones a JSON value and applies every string-replacement rule to each
 * string leaf. Returns a fresh object graph (safe for the structural passes to
 * mutate in place).
 */
function applyStringRules(data: JsonValue): JsonValue {
  if (data === null) {
    return data
  }

  if (typeof data === 'string') {
    let result = data
    for (const rule of MIGRATION_RULES) {
      if (rule.stringReplacement) {
        if (typeof rule.stringReplacement.replacement === 'string') {
          result = result.replace(
            rule.stringReplacement.pattern,
            rule.stringReplacement.replacement,
          )
        } else {
          result = result.replace(
            rule.stringReplacement.pattern,
            rule.stringReplacement.replacement,
          )
        }
      }
    }
    return result
  }

  if (Array.isArray(data)) {
    return data.map((item) => applyStringRules(item))
  }

  if (typeof data === 'object') {
    return applyStringRulesToObject(data)
  }

  return data
}

function applyStringRulesToObject(data: JsonObject): JsonObject {
  const migrated: JsonObject = {}
  for (const [key, value] of Object.entries(data)) {
    migrated[key] = value === undefined ? undefined : applyStringRules(value)
  }
  return migrated
}

// ── Structural-migration helpers ──────────────────────────────────────────────

/** The value when it is a JSON object, otherwise undefined. */
/** The object held at `parent[key]`, creating an empty one there when it is absent. */
function ensureObject(parent: JsonObject, key: string): JsonObject {
  const existing = parent[key]
  if (isJsonObject(existing)) return existing
  const created: JsonObject = {}
  parent[key] = created
  return created
}

/** Deep copy of a JSON value. */
function cloneJson<T extends JsonValue>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

const px = (value: number) => ({ value, unit: 'px' })

/** 2.x default focus-glow block for a given theme mode. */
const defaultFocus = (mode: string) => ({
  color: { $type: 'color', $value: `{brand.modes.${mode}.palettes.core-colors.interactive.tone}` },
  'border-size': { $type: 'number', $value: px(1) },
  margin: { $type: 'number', $value: px(2) },
  blur: { $type: 'number', $value: px(4) },
})

/** 2.x default link hover-treatment block. */
const defaultLink = () => ({
  decoration: { $type: 'string', $value: 'underline' },
  style: { $type: 'string', $value: 'normal' },
  weight: { $type: 'string', $value: '400' },
})

/** 2.x default hover overlay color for a given theme mode. */
const defaultHoverColor = (mode: string) => ({
  $type: 'color',
  $value: `{brand.modes.${mode}.palettes.neutral.400.color.tone}`,
})

/** Stamp the structure version onto a file root (informational; idempotent). */
function stampVersion(root: JsonValue | undefined): void {
  if (!isJsonObject(root)) return
  const extensions = ensureObject(root, '$extensions')
  extensions['recursica.metadata'] = {
    ...objectAt(extensions['recursica.metadata']),
    version: TARGET_STRUCTURE_VERSION,
  }
}

/**
 * Brand: reshape `modes.<mode>.states` from the 1.x shape to 2.x. Idempotent —
 * only reshapes `hover` when it is still a bare number, and only adds `focus` /
 * `link` when absent.
 */
/**
 * Brand: rename the per-mode container `themes` → `modes`, preserving its position in the object.
 *
 * `light`/`dark` are modes; a *theme* is a whole brand + ui-kit pair, so the old key read as
 * though each entry were a complete theme. Structure-driven and idempotent: a file that already
 * uses `modes` is left alone, and a file carrying both keeps the newer one.
 *
 * Must run before the other brand migrations, which all read `brand.modes`.
 */
export function renameBrandThemesToModes(root: JsonObject): JsonObject {
  const brand = root.brand ?? root
  if (!isJsonObject(brand)) return root
  if (!brand.themes || brand.modes) {
    // Nothing to do — already migrated, or no per-mode container at all.
    if (brand.themes && brand.modes) delete brand.themes
    return root
  }
  // Rebuild so `modes` sits where `themes` did rather than being appended at the end; the JSON
  // is read by people as well as machines and the mode block belongs at the top.
  const rebuilt: JsonObject = {}
  for (const [key, value] of Object.entries(brand)) {
    rebuilt[key === 'themes' ? 'modes' : key] = value
  }
  for (const key of Object.keys(brand)) delete brand[key]
  Object.assign(brand, rebuilt)
  return root
}

export function migrateBrandTo2x(root: JsonObject): JsonObject {
  const modes = objectAt(getJsonPath(root.brand ?? root, ['modes']))
  if (modes) {
    for (const mode of Object.keys(modes)) {
      const states = objectAt(getJsonPath(modes[mode], ['states']))
      if (!states) continue
      // 1.x `hover` was a bare opacity number → { color, opacity } (preserve the number as opacity)
      if (
        isJsonObject(states.hover) &&
        '$value' in states.hover &&
        !('color' in states.hover) &&
        !('opacity' in states.hover)
      ) {
        states.hover = { color: defaultHoverColor(mode), opacity: states.hover }
      }
      if (!states.focus) states.focus = defaultFocus(mode)
      if (!states.link) states.link = defaultLink()
    }
  }
  stampVersion(root)
  return root
}

// ── 1.x → 2.x uikit: value overlay ──────────────────────────────────────────
// The 1.x→2.x uikit refactor touched almost every component (colour-key renames,
// selection-state axes, component splits, property relocations). Rather than a
// fragile in-place reshape of every component, we OVERLAY the old file's values
// onto the CURRENT uikit used as a template: the result is always structurally
// current (so it validates and renders correctly), and each old value is placed
// at its 2.x path via `mapOldUikitPath`. Values with no 2.x home (hover/focus/
// per-component disabled-opacity — all global in 2.x) are intentionally dropped.

// The bundled ui-kit is written in the short layer form; an overlay maps old values onto the
// current structure path by path, so it needs the layers written out.
const CURRENT_UIKIT_TEMPLATE: JsonObject = expandLayers(uikitTemplate['ui-kit'])

const FORM_INPUTS = new Set([
  'text-field',
  'textarea',
  'number-input',
  'date-picker',
  'time-picker',
  'dropdown',
  'autocomplete',
  'file-input',
  'file-upload',
  'transfer-list',
])
const SELECTION_STATES: Record<string, string[]> = {
  checkbox: ['checked', 'unchecked', 'indeterminate'],
  'radio-button': ['selected', 'unselected'],
  switch: ['selected', 'unselected'],
}
const INTERACTION_SUFFIX = /-(hover|focus|visited)$/

/** Rename a 1.x colour-property key to its 2.x form, or null to drop it. */
function renameColorKey(k: string): string | null {
  if (INTERACTION_SUFFIX.test(k)) return null
  if (k.endsWith('-color')) return k
  if (k === 'background-read-only') return 'background-color-read-only'
  if (k === 'background' || k === 'text' || k === 'border' || k === 'icon') return `${k}-color`
  if (/-(background|border)$/.test(k)) return `${k}-color`
  if (k === 'divider' || k === 'asterisk') return `${k}-color`
  return k
}

/** accordion-item was split into accordion-item / accordion-header / accordion-content. */
function mapAccordionItem(segs: string[]): string[] | null {
  const p = segs.slice(3)
  const j = p.join('.')
  const HDR = 'components.accordion-header.properties.'
  const CON = 'components.accordion-content.properties.'
  const IT = 'components.accordion-item.properties.'
  const simple: Record<string, string> = {
    'border-radius': `${IT}border-radius`,
    'item-border-size': `${IT}border-size`,
    'elevation-item': `${IT}elevation`,
    'header-horizontal-padding': `${HDR}horizontal-padding`,
    'header-vertical-padding': `${HDR}vertical-padding`,
    'icon-gap': `${HDR}icon-gap`,
    'icon-left-size': `${HDR}icon-left-size`,
    'icon-right-size': `${HDR}icon-right-size`,
    'content-border-radius': `${CON}border-radius`,
    'content-border-size': `${CON}border-size`,
    'content-bottom-padding': `${CON}bottom-padding`,
    'content-horizontal-padding': `${CON}horizontal-padding`,
    'content-margin': `${CON}margin`,
    'content-top-padding': `${CON}top-padding`,
    'elevation-content': `${CON}elevation`,
  }
  if (simple[j]) return [simple[j]]
  if (p[0] === 'header-text') return [`${HDR}text.${p.slice(1).join('.')}`]
  if (p[0] === 'content-text') return [`${CON}text.${p.slice(1).join('.')}`]
  if (p[0] === 'hover-color' || p[0] === 'hover-opacity') return []
  if (p[0] === 'colors') {
    const layer = p[1],
      key = p[2]
    const H = (app: string, ck: string) =>
      `components.accordion-header.variants.appearance.${app}.properties.colors.${layer}.${ck}`
    if (key === 'background-collapsed') return [H('closed', 'background-color')]
    if (key === 'background-expanded') return [H('open', 'background-color')]
    if (key === 'text') return [H('closed', 'text-color'), H('open', 'text-color')]
    if (key === 'icon') return [H('closed', 'icon-color'), H('open', 'icon-color')]
    if (key === 'item-border-color')
      return [
        `components.accordion-item.properties.colors.${layer}.border-color`,
        H('closed', 'border-color'),
        H('open', 'border-color'),
      ]
    if (key === 'content-background')
      return [`components.accordion-content.properties.colors.${layer}.background-color`]
    if (key === 'content-border-color')
      return [`components.accordion-content.properties.colors.${layer}.border-color`]
    if (key === 'content-text')
      return [`components.accordion-content.properties.colors.${layer}.text-color`]
  }
  return null
}

/**
 * tree gained a selection-state axis: the flat `selected-*` / `unselected-*` colour keys and
 * the `selected-text` / `unselected-text` typography groups moved under
 * `variants/selection-states/{selected,unselected}/properties/{colors,text}`.
 * Without this mapping every tree colour and type value would be dropped and the template's
 * own defaults kept — including a `{brand.fonts.secondary}` font that a single-font brand has
 * no target for, which then blocks export.
 */
function mapTree(segs: string[]): string[] | null {
  if (segs[2] !== 'properties') return null
  const SS = (state: string, rest: string) =>
    `components.tree.variants.selection-states.${state}.properties.${rest}`

  // properties.{selected,unselected}-text.<k> → …/<state>/properties/text/<k>
  const textMatch = /^(selected|unselected)-text$/.exec(segs[3] ?? '')
  if (textMatch && segs.length > 4) return [SS(textMatch[1], `text.${segs.slice(4).join('.')}`)]

  if (segs[3] === 'colors' && segs.length === 6) {
    const layer = segs[4]
    const key = segs[5]
    // hover-* has no per-component home in 2.x (hover is global) — intentionally dropped.
    if (key.startsWith('hover-')) return []
    const colorMatch = /^(selected|unselected)-(background|border-color|text)$/.exec(key)
    if (colorMatch) {
      const [, state, prop] = colorMatch
      const newKey = prop === 'border-color' ? 'border-color' : `${prop}-color`
      return [SS(state, `colors.${layer}.${newKey}`)]
    }
  }
  return null
}

/** The table parts that carried per-state cell/text colours in 1.x. */
const TABLE_PARTS = new Set(['table-cell', 'table-header', 'table-footer'])

/**
 * table-cell / table-header / table-footer carried the enabled and disabled colours side by
 * side as `<prop>-color-enabled` / `<prop>-color-disabled`. In 2.x the enabled pair is the
 * component's own `properties.colors`, and disabled moved onto the `states` variant axis:
 *
 *   properties.colors.<layer>.text-color-enabled  → properties.colors.<layer>.text-color
 *   properties.colors.<layer>.text-color-disabled → variants.states.disabled.properties
 *                                                     .colors.<layer>.text-color
 *
 * Without this mapping neither value has a 2.x home, so the overlay keeps the template's own
 * table colours and the user's are silently dropped. Every other key on these three components
 * (sorted/unsorted, dividers, text styles) already maps 1:1.
 */
function mapTable(comp: string, segs: string[]): string[] | null {
  if (segs[2] !== 'properties' || segs[3] !== 'colors' || segs.length !== 6) return null
  const layer = segs[4]
  const m = /^(text|cell)-color-(enabled|disabled)$/.exec(segs[5])
  if (!m) return null
  const [, prop, state] = m
  const key = `colors.${layer}.${prop}-color`
  return state === 'enabled'
    ? [`components.${comp}.properties.${key}`]
    : [`components.${comp}.variants.states.disabled.properties.${key}`]
}

/**
 * Maps a 1.x uikit leaf path (relative to `ui-kit`, e.g. `components.button.…`)
 * to its 2.x path(s). Returns an empty array for values with no 2.x home (they
 * are intentionally dropped). One old value can map to several 2.x paths (e.g. a
 * shared disabled colour that became per-selection-state).
 */
export function mapOldUikitPath(path: string): string[] {
  let segs = path.split('.')
  const comp = segs[0] === 'components' ? segs[1] : null
  if (/\.states\.(focus|visited|visited-hover|hover)\./.test(`.${path}.`)) return []
  const last0 = segs[segs.length - 1]
  if (/^(hover-color|hover-opacity|hover-elevation|border-size-focus)$/.test(last0)) return []
  if (last0 === 'disabled-opacity' && !(comp && SELECTION_STATES[comp])) return []

  if (comp === 'accordion-item' && segs[2] === 'properties') {
    const r = mapAccordionItem(segs)
    if (r) return r
  }
  if (comp === 'tree') {
    const r = mapTree(segs)
    if (r) return r
  }
  if (comp && TABLE_PARTS.has(comp)) {
    const r = mapTable(comp, segs)
    if (r) return r
  }
  // `table` lost highlight-on-hover entirely in 2.x (hover is global) — drop it explicitly
  // rather than letting it fall through to a 2.x path that does not exist.
  if (comp === 'table' && /^highlight-on-hover-(color|opacity)$/.test(last0)) return []
  if (
    comp === 'modal' &&
    segs[2] === 'properties' &&
    segs[3] === 'colors' &&
    segs[5] === 'background'
  ) {
    const layer = segs[4]
    return ['header', 'content', 'footer'].map(
      (x) => `components.modal.properties.colors.${layer}.${x}-background-color`,
    )
  }
  if (
    comp === 'panel' &&
    segs[2] === 'properties' &&
    segs[3] === 'colors' &&
    segs[5] === 'header-footer-background'
  ) {
    const layer = segs[4]
    return ['header', 'footer'].map(
      (x) => `components.panel.properties.colors.${layer}.${x}-background-color`,
    )
  }
  if (comp === 'chip') {
    const vi = segs.indexOf('variants')
    if (vi >= 0 && segs[vi + 1] === 'styles') {
      const st = segs[vi + 2],
        rest = segs.slice(vi + 3)
      const head =
        st === 'error'
          ? ['variants', 'selection-states', 'unselected', 'variants', 'states', 'error']
          : st === 'error-selected'
            ? ['variants', 'selection-states', 'selected', 'variants', 'states', 'error']
            : ['variants', 'selection-states', st]
      segs = ['components', 'chip', ...head, ...rest]
    }
  }
  if (comp && SELECTION_STATES[comp]) {
    const S = SELECTION_STATES[comp]
    if (segs[2] === 'properties' && segs[3] === 'colors') {
      const layer = segs[4],
        key = segs[5]
      const m = key.match(
        /^(background|border|icon|thumb|track)-(checked|unchecked|indeterminate|selected|unselected)$/,
      )
      if (m)
        return [
          `components.${comp}.variants.selection-states.${m[2]}.properties.colors.${layer}.${m[1]}-color`,
        ]
      const dm = key.match(/^disabled-(background|border|icon)$/)
      if (dm)
        return S.map(
          (s) =>
            `components.${comp}.variants.selection-states.${s}.variants.states.disabled.properties.colors.${layer}.${dm[1]}-color`,
        )
      if (key === 'icon-color') {
        const st = comp === 'checkbox' ? ['checked', 'indeterminate'] : ['selected']
        return st.map(
          (s) =>
            `components.${comp}.variants.selection-states.${s}.properties.colors.${layer}.icon-color`,
        )
      }
    }
    if (segs[2] === 'properties' && segs[3] === 'disabled-opacity') {
      return S.map(
        (s) =>
          `components.${comp}.variants.selection-states.${s}.variants.states.disabled.properties.opacity`,
      )
    }
  }
  if (comp === 'timeline-bullet') {
    const ti = segs.indexOf('types')
    if (ti >= 0) {
      const type = segs[ti + 1]
      if (segs[ti + 2] === 'properties' && segs[ti + 3] === 'colors') {
        const layer = segs[ti + 4],
          key = segs[ti + 5] || ''
        const m = key.match(/^(active|inactive)-(.+)$/)
        if (m) {
          const nk = renameColorKey(m[2]) || m[2]
          return [
            `components.timeline-bullet.variants.types.${type}.variants.selection-states.${m[1]}.properties.colors.${layer}.${nk}`,
          ]
        }
      }
      if (segs[ti + 2] === 'properties') {
        const m = (segs[ti + 3] || '').match(/^(active|inactive)-avatar-opacity$/)
        if (m)
          return [
            `components.timeline-bullet.variants.types.${type}.variants.selection-states.${m[1]}.properties.avatar-opacity`,
          ]
      }
    }
  }
  if (comp === 'timeline' && segs[2] === 'properties') {
    if (segs[3] === 'colors') {
      const layer = segs[4],
        key = segs[5] || ''
      const m = key.match(/^(active|inactive)-(.+)$/)
      if (m) {
        const nk = renameColorKey(m[2]) || m[2]
        return [
          `components.timeline.variants.selection-states.${m[1]}.properties.colors.${layer}.${nk}`,
        ]
      }
    }
    const cm = (segs[3] || '').match(/^(active|inactive)-connector-size$/)
    if (cm)
      return [`components.timeline.variants.selection-states.${cm[1]}.properties.connector-size`]
  }
  // Form inputs: the `default` interaction state was promoted to component-level properties.
  segs = `.${segs.join('.')}.`
    .replace('.variants.states.default.properties.', '.properties.')
    .slice(1, -1)
    .split('.')
  if (
    comp &&
    FORM_INPUTS.has(comp) &&
    segs[2] === 'properties' &&
    (segs[3] === 'max-width' || segs[3] === 'min-width') &&
    segs.length === 4
  ) {
    return ['stacked', 'side-by-side'].map(
      (l) => `components.${comp}.variants.layouts.${l}.properties.${segs[3]}`,
    )
  }
  // Final scalar-property renames / drops.
  const li = segs.length - 1
  if (segs[li] === 'step-indicator-color-active') return []
  if (segs[li] === 'scroll-divider-thickness') segs[li] = 'scroll-divider-size'
  else if (segs[li] === 'thickness') segs[li] = 'thickness-size'
  else if (comp === 'autocomplete' && segs[li] === 'min-height') segs[li] = 'height'
  // Generic colour-key rename (last segment inside a `colors` block).
  const cIdx = segs.lastIndexOf('colors')
  if (cIdx >= 0) {
    const ki = segs[cIdx + 1] && /^layer-/.test(segs[cIdx + 1]) ? cIdx + 2 : cIdx + 1
    if (ki === segs.length - 1) {
      const nk = renameColorKey(segs[ki])
      if (nk === null) return []
      segs[ki] = nk
    }
  }
  return [segs.join('.')]
}

/** True when the uikit is the older (1.x) structure that needs the value overlay. */
function isOldUikitStructure(uikit: JsonObject | undefined): boolean {
  const c = objectAt(uikit?.components)
  if (!c) return false
  if (getJsonPath(c, ['chip', 'variants', 'styles'])) return true // chip axis was `styles`, now `selection-states`
  if (getJsonPath(c, ['text-field', 'variants', 'states', 'default'])) return true // form-input `default` state was promoted
  if (getJsonPath(c, ['checkbox', 'properties', 'colors'])) return true // checkbox colours were flat, now per selection-state
  if (getJsonPath(c, ['tree', 'properties', 'selected-text'])) return true // tree text/colours were flat, now per selection-state
  if (getJsonPath(c, ['table-cell', 'properties', 'colors', 'layer-0', 'text-color-enabled']))
    return true
  // ^ table colours were per-state suffixes, now split across properties / states.disabled
  return false
}

/** Overlay the (string-migrated) old uikit's values onto the current uikit template. */
function overlayOldUikit(root: JsonObject): JsonObject {
  const oldUikit = root['ui-kit'] ?? root
  const template = cloneJson(CURRENT_UIKIT_TEMPLATE)
  const setAt = (segs: string[], value: JsonObject): void => {
    const node = getJsonPath(template, segs.slice(0, -1))
    const leaf = segs[segs.length - 1]
    if (isJsonObject(node) && leaf in node) node[leaf] = cloneJson(value)
  }
  const walk = (node: JsonValue | undefined, p: string): void => {
    if (Array.isArray(node)) {
      node.forEach((entry, i) => walk(entry, p ? `${p}.${i}` : `${i}`))
      return
    }
    if (!isJsonObject(node)) return
    if ('$value' in node) {
      for (const np of mapOldUikitPath(p)) setAt(np.split('.'), node)
      return
    }
    for (const k of Object.keys(node)) {
      if (k.startsWith('$')) continue
      walk(node[k], p ? `${p}.${k}` : k)
    }
  }
  walk(
    {
      components: getJsonPath(oldUikit, ['components']),
      globals: getJsonPath(oldUikit, ['globals']),
    },
    '',
  )
  const out = root['ui-kit'] ? { ...root, 'ui-kit': template } : template
  stampVersion(out)
  return out
}

/**
 * UIKit: rename the error-border global, strip per-component interaction states
 * that became global in 2.x (hover/focus/visited-hover), and prune the emptied
 * `states` / `variants` containers. Idempotent.
 */
export function migrateUikitTo2x(root: JsonObject): JsonObject {
  const uikit = objectAt(root['ui-kit'] ?? root)
  // Rename globals.form.field.colors.border-error → error-border-color (the key;
  // references are handled by the string rule).
  const colors = objectAt(getJsonPath(uikit, ['globals', 'form', 'field', 'colors']))
  if (colors && colors['border-error'] && !colors['error-border-color']) {
    colors['error-border-color'] = colors['border-error']
    delete colors['border-error']
  }

  const components = objectAt(uikit?.components)

  // Disabled-state global: components reference {ui-kit.globals.states.disabled}, which in turn
  // references the brand value. Ensure the global exists and repoint any legacy component
  // references from {brand.states.disabled} onto it. (The global's own $value stays on brand.)
  if (uikit && components) {
    let usesBrandDisabled = false
    const repoint = (node: JsonValue | undefined): void => {
      if (Array.isArray(node)) {
        node.forEach(repoint)
        return
      }
      if (!isJsonObject(node)) return
      for (const k of Object.keys(node)) {
        if (k === '$value' && node[k] === '{brand.states.disabled}') {
          node[k] = '{ui-kit.globals.states.disabled}'
          usesBrandDisabled = true
        } else {
          repoint(node[k])
        }
      }
    }
    repoint(components)
    const alreadyRefsGlobal = JSON.stringify(components).includes(
      '{ui-kit.globals.states.disabled}',
    )
    if (usesBrandDisabled || alreadyRefsGlobal) {
      const globalStates = ensureObject(ensureObject(uikit, 'globals'), 'states')
      if (!globalStates.disabled) {
        globalStates.disabled = { $type: 'number', $value: '{brand.states.disabled}' }
      }
    }
  }

  // Segmented control item: selected/unselected property groups (+ selected-text/unselected-text)
  // → variants/selection-states/{selected,unselected}/properties/{…, text}.
  const sci = objectAt(components?.['segmented-control-item'])
  const sciProps = objectAt(sci?.properties)
  if (sci && sciProps && sciProps.selected) {
    const p = sciProps
    const mkState = (block: JsonValue | undefined, text: JsonValue | undefined): JsonObject => {
      const blockObj = objectAt(block)
      const props: JsonObject = {}
      if (blockObj?.colors) props.colors = blockObj.colors
      for (const k of ['elevation', 'border-size', 'border-radius'])
        if (blockObj && k in blockObj) props[k] = blockObj[k]
      if (text) props.text = text
      return { properties: props }
    }
    ensureObject(sci, 'variants')['selection-states'] = {
      selected: mkState(p.selected, p['selected-text']),
      unselected: mkState(p.unselected, p['unselected-text']),
    }
    delete p.selected
    delete p.unselected
    delete p['selected-text']
    delete p['unselected-text']
  }

  // Menu item: per-layer selected-item/unselected-item colour groups →
  // variants/selection-states/{selected,unselected}/properties/colors/<layer>/<prop>.
  const menuItem = objectAt(components?.['menu-item'])
  const miProps = objectAt(menuItem?.properties)
  const miColors = objectAt(miProps?.colors)
  if (
    menuItem &&
    miProps &&
    miColors &&
    Object.values(miColors).some((layer) => isJsonObject(layer) && layer['selected-item'])
  ) {
    // The disabled state is per selection-state in 2.x: nest a copy under each.
    const disabledBlock = getJsonPath(menuItem, ['variants', 'states', 'disabled'])
    const mkState = (itemKey: string): JsonObject => {
      const perLayer: JsonObject = {}
      for (const [layerName, layerObj] of Object.entries(miColors)) {
        if (layerName.startsWith('$') || !isJsonObject(layerObj)) continue
        const item = layerObj[itemKey]
        if (item) perLayer[layerName] = cloneJson(item)
      }
      const state: JsonObject = { properties: { colors: perLayer } }
      if (disabledBlock) state.variants = { states: { disabled: cloneJson(disabledBlock) } }
      return state
    }
    const miVariants = ensureObject(menuItem, 'variants')
    miVariants['selection-states'] = {
      unselected: mkState('unselected-item'),
      selected: mkState('selected-item'),
    }
    delete miProps.colors
    if (miVariants.states) delete miVariants.states
  }

  // Tabs: split per-tab appearance into a new `tabs-item` component with active/inactive as a
  // selection-state variant, per style. Item colors/border-size come from the old
  // tabs/variants/styles/<style>/properties/{active,inactive}; text from tabs/properties/{active,inactive}-text.
  // Per-tab sizing also moves onto tabs-item (per style): min/max-width were global on the
  // container; padding/icon-size/element-gap were per-orientation — take the horizontal set.
  const tabs = objectAt(components?.tabs)
  const tabStyles = objectAt(getJsonPath(tabs, ['variants', 'styles']))
  if (
    components &&
    tabs &&
    tabStyles &&
    Object.values(tabStyles).some((s) => getJsonPath(s, ['properties', 'active']))
  ) {
    const tabsProps = objectAt(tabs.properties)
    const activeText = tabsProps?.['active-text']
    const inactiveText = tabsProps?.['inactive-text']
    const globalMin = tabsProps?.['min-width']
    const globalMax = tabsProps?.['max-width']
    const horizProps =
      objectAt(getJsonPath(tabs, ['variants', 'orientation', 'horizontal', 'properties'])) ?? {}
    const vertProps =
      objectAt(getJsonPath(tabs, ['variants', 'orientation', 'vertical', 'properties'])) ?? {}
    const SIZE_KEYS = ['horizontal-padding', 'vertical-padding', 'icon-size', 'element-gap']
    // tab-content-alignment moves onto tabs-item, per style × orientation.
    const horizAlign = horizProps['tab-content-alignment']
    const vertAlign = vertProps['tab-content-alignment']
    const itemStyles: JsonObject = {}
    for (const [sname, s] of Object.entries(tabStyles)) {
      if (sname.startsWith('$')) continue
      const props = objectAt(getJsonPath(s, ['properties'])) ?? {}
      if (!props.active) continue
      const mkState = (block: JsonValue | undefined, text: JsonValue | undefined): JsonObject => {
        const blockObj = objectAt(block)
        const pp: JsonObject = {}
        if (blockObj?.colors) pp.colors = blockObj.colors
        if (blockObj && 'border-size' in blockObj) pp['border-size'] = blockObj['border-size']
        if (text) pp.text = cloneJson(text)
        return { properties: pp }
      }
      const itemProps: JsonObject = {}
      const istyle: JsonObject = { properties: itemProps }
      const borderRadius = props['border-radius']
      if (borderRadius) itemProps['border-radius'] = borderRadius
      if (globalMin) itemProps['min-width'] = cloneJson(globalMin)
      if (globalMax) itemProps['max-width'] = cloneJson(globalMax)
      for (const k of SIZE_KEYS) {
        const size = horizProps[k]
        if (size) itemProps[k] = cloneJson(size)
      }
      const itemVariants: JsonObject = {
        'selection-states': {
          inactive: mkState(props.inactive, inactiveText),
          active: mkState(props.active, activeText),
        },
      }
      istyle.variants = itemVariants
      if (horizAlign || vertAlign) {
        itemVariants.orientation = {
          horizontal: {
            properties: horizAlign ? { 'tab-content-alignment': cloneJson(horizAlign) } : {},
          },
          vertical: {
            properties: vertAlign ? { 'tab-content-alignment': cloneJson(vertAlign) } : {},
          },
        }
      }
      itemStyles[sname] = istyle
      delete props.active
      delete props.inactive
      delete props['border-radius']
    }
    components['tabs-item'] = { variants: { styles: itemStyles } }
    if (tabsProps) {
      delete tabsProps['active-text']
      delete tabsProps['inactive-text']
      delete tabsProps['min-width']
      delete tabsProps['max-width']
    }
    // space-between-tabs moves onto each style's per-orientation group (per style × orientation).
    for (const o of ['horizontal', 'vertical']) {
      const sbt = getJsonPath(tabs, [
        'variants',
        'orientation',
        o,
        'properties',
        'space-between-tabs',
      ])
      if (!sbt) continue
      for (const [sname, st] of Object.entries(tabStyles)) {
        if (sname.startsWith('$')) continue
        const so = objectAt(getJsonPath(st, ['variants', 'orientation', o]))
        if (so) ensureObject(so, 'properties')['space-between-tabs'] = cloneJson(sbt)
      }
    }
    // Sizing, alignment, and spacing have all moved off the container's top-level orientation axis.
    const tabsVariants = objectAt(tabs.variants)
    if (tabsVariants) delete tabsVariants.orientation
  }

  // Table: row hover is driven by the global theme hover state in 2.x, so the per-component
  // highlight-on-hover color/opacity overrides are removed from every layer.
  const tableProps = objectAt(getJsonPath(components, ['table', 'properties']))
  if (tableProps) {
    for (const layer of Object.values(objectAt(tableProps.colors) ?? {})) {
      if (isJsonObject(layer)) delete layer['highlight-on-hover-color']
    }
    for (const layer of Object.values(objectAt(tableProps.opacities) ?? {})) {
      if (isJsonObject(layer)) delete layer['highlight-on-hover-opacity']
    }
  }

  // Pagination: the active-page button ref moved out of variants.states.active.properties.pages
  // onto a top-level properties.active-pages (matching inactive-pages / navigation-controls), and
  // the now-empty variants block is dropped.
  const pagination = objectAt(components?.pagination)
  const activePages = getJsonPath(pagination, [
    'variants',
    'states',
    'active',
    'properties',
    'pages',
  ])
  if (pagination && activePages && !getJsonPath(pagination, ['properties', 'active-pages'])) {
    ensureObject(pagination, 'properties')['active-pages'] = cloneJson(activePages)
    delete pagination.variants
  }

  // Panel: the shared header/footer background split into separate header and footer colours.
  const panelColors = objectAt(getJsonPath(components, ['panel', 'properties', 'colors']))
  if (panelColors) {
    for (const layer of Object.values(panelColors)) {
      if (!isJsonObject(layer)) continue
      const shared = layer['header-footer-background-color']
      if (!shared) continue
      if (!layer['header-background-color']) layer['header-background-color'] = cloneJson(shared)
      if (!layer['footer-background-color']) layer['footer-background-color'] = cloneJson(shared)
      delete layer['header-footer-background-color']
    }
  }

  // Modal: the single background split into separate header, content, and footer colours.
  const modalColors = objectAt(getJsonPath(components, ['modal', 'properties', 'colors']))
  if (modalColors) {
    for (const layer of Object.values(modalColors)) {
      if (!isJsonObject(layer)) continue
      const shared = layer['background-color']
      if (!shared) continue
      if (!layer['header-background-color']) layer['header-background-color'] = cloneJson(shared)
      if (!layer['content-background-color']) layer['content-background-color'] = cloneJson(shared)
      if (!layer['footer-background-color']) layer['footer-background-color'] = cloneJson(shared)
      delete layer['background-color']
    }
  }

  // Modal: the single horizontal/vertical padding split into header/footer + content padding.
  const modalProps = objectAt(getJsonPath(components, ['modal', 'properties']))
  if (modalProps) {
    for (const axis of ['horizontal', 'vertical']) {
      const shared = modalProps[`${axis}-padding`]
      if (!shared) continue
      if (!modalProps[`header-footer-${axis}-padding`])
        modalProps[`header-footer-${axis}-padding`] = cloneJson(shared)
      if (!modalProps[`content-${axis}-padding`])
        modalProps[`content-${axis}-padding`] = cloneJson(shared)
      delete modalProps[`${axis}-padding`]
    }
  }

  const REMOVED_STATES = new Set(['hover', 'focus', 'visited-hover'])
  const prune = (node: JsonValue | undefined): void => {
    if (!isJsonObject(node) || '$value' in node) return
    // Recurse first so empties propagate bottom-up.
    for (const key of Object.keys(node)) prune(node[key])
    const states = node.states
    if (isJsonObject(states) && !('$value' in states)) {
      for (const s of Object.keys(states)) if (REMOVED_STATES.has(s)) delete states[s]
      if (Object.keys(states).length === 0) delete node.states
    }
    const variants = node.variants
    if (isJsonObject(variants) && !('$value' in variants) && Object.keys(variants).length === 0) {
      delete node.variants
    }
  }
  prune(uikit?.components)

  // Older (1.x) files diverge structurally from 2.x in ways the in-place passes above don't
  // fully cover (colour-key renames, selection-state axes, component splits, …). Overlay the
  // reshaped-so-far values onto the current uikit template so the result is guaranteed to be
  // structurally current (validates + renders) while carrying the user's values across.
  if (isOldUikitStructure(uikit)) {
    return overlayOldUikit(root)
  }

  stampVersion(root)
  return root
}

// ── 2.0.x → 2.1.0: split the interactive fill from the readable interactive colour ──────
//
// A brand layer models two different interactive values, but before 2.1.0 both lived under a
// single key:
//
//   elements.interactive.tone   — the interactive *fill* (solid button backgrounds, switch
//                                 tracks, stepper indicators)
//   elements.interactive.color  — the colour that must stay legible against this layer's own
//                                 surface (interactive text, icons, outlines)
//
// With one key the two could not diverge, so a fill colour that failed contrast as text could
// not be corrected without also repainting the fill — and every component text/icon binding
// pointed at the fill. On a theme whose interactive tone works as a fill but not as text, all
// interactive text rendered unreadable.
//
// The rename is safe because `tone` carried no per-layer information in practice: it was a
// pass-through of palettes.core-colors.interactive.tone on every layer except where a contrast
// fix had been written into it — and such a value is a readable colour, so it belongs under
// `color`.

/**
 * Brand: rename `layers.<layer>.elements.interactive.tone` to `.color`, preserving the value
 * and key order. Idempotent — a layer that already has `.color` is left alone, and `.tone`
 * beside an existing `.color` is left in place rather than clobbering it.
 */
export function migrateInteractiveElementTo2_1(root: JsonObject): JsonObject {
  const modes = objectAt(getJsonPath(root, ['brand', 'modes']))
  if (!modes) return root

  for (const theme of Object.values(modes)) {
    const layers = objectAt(getJsonPath(theme, ['layers']))
    if (!layers) continue

    for (const layer of Object.values(layers)) {
      const elements = objectAt(getJsonPath(layer, ['elements']))
      const interactive = objectAt(elements?.interactive)
      if (!elements || !interactive) continue
      if (interactive.color || !interactive.tone) continue

      // Rebuild so `color` takes the position `tone` held.
      const rebuilt: JsonObject = {}
      for (const [key, value] of Object.entries(interactive)) {
        rebuilt[key === 'tone' ? 'color' : key] = value
      }
      elements.interactive = rebuilt
    }
  }

  return root
}

/**
 * ui-kit: repoint references to `layers.<n>.elements.interactive.tone` by role.
 *
 *   text-color / icon-color  → layers.<n>.elements.interactive.color   (readable)
 *   everything else          → palettes.core-colors.interactive.tone   (the fill)
 *
 * Fills move off the layer entirely: the layer never carried a distinct fill, so pointing them
 * at the brand palette is both truer and stable across layers.
 *
 * Path-aware by necessity — MIGRATION_RULES applies to string leaves with no knowledge of the
 * owning key, so a blanket replacement could not tell a text colour from a fill.
 */
export function repointInteractiveRefsTo2_1(root: JsonObject): JsonObject {
  const READABLE = new Set(['text-color', 'icon-color'])
  const LAYER_TONE = /^\{brand\.layers\.layer-([0-3])\.elements\.interactive\.tone\}$/

  const visit = (node: JsonValue | undefined, ownKey: string | null): void => {
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry, ownKey)
      return
    }
    if (!isJsonObject(node)) return

    if (typeof node.$value === 'string') {
      const match = LAYER_TONE.exec(node.$value.trim())
      if (match) {
        node.$value =
          ownKey && READABLE.has(ownKey)
            ? `{brand.layers.layer-${match[1]}.elements.interactive.color}`
            : '{brand.palettes.core-colors.interactive.tone}'
      }
    }

    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      visit(value, key)
    }
  }

  visit(root, null)
  return root
}

// ── 2.1.0 → 2.1.1: repair Google Fonts URLs corrupted by pasted @import snippets ────────────
//
// Forge's Google Fonts URL field stored whatever was pasted into it without validating it was a
// bare URL. Copying Google Fonts' "Embed" panel `@import url('...');` snippet — or just
// selecting from `https:` through the trailing `');` — left `'`, `)`, and `;` on the end; all
// three are legal URL characters, so `new URL()` never rejected them. Rebuilding the URL then
// re-encoded that debris with `encodeURIComponent`, which escapes `;` but not `'` or `)`,
// producing `...&display=swap')%3B` instead of `...&display=swap`. The source bug is fixed (see
// `sanitizeGoogleFontsUrl` and its call sites in GoogleFontsModal.tsx / EditFontVariantsModal.tsx),
// but tokens files exported before the fix still carry the corrupted value — this repairs them
// on import.

/**
 * tokens: sanitize every `$extensions['com.google.fonts'].url` value in place. Idempotent — an
 * already-clean URL is returned unchanged by `sanitizeGoogleFontsUrl`.
 */
export function repairCorruptedGoogleFontsUrls(root: JsonObject): JsonObject {
  const visit = (node: JsonValue | undefined): void => {
    if (Array.isArray(node)) {
      node.forEach(visit)
      return
    }
    if (!isJsonObject(node)) return
    const googleFonts = objectAt(getJsonPath(node, ['$extensions', 'com.google.fonts']))
    if (googleFonts && typeof googleFonts.url === 'string') {
      googleFonts.url = sanitizeGoogleFontsUrl(googleFonts.url)
    }
    for (const key of Object.keys(node)) {
      if (!key.startsWith('$')) visit(node[key])
    }
  }
  visit(root)
  stampVersion(root)
  return root
}

// ── 2.1.1 → 2.2.0: one owner per property (see docs/UIKIT_GENERATOR_DECISIONS.md, decision 4) ─────
//
// The CSS export now emits one stable root property per ui-kit property, taken from the single
// variant node that owns it. These keys were a second definition of a property another node owns,
// with nothing in the JSON saying which wins, so they are removed:
//   - button `sizes.<size>.properties.min-width` / `horizontal-padding` (owned by `content`)
//   - button `styles.text.properties.colors.layers.layer-3` (stray border-color the other styles lack)
//   - avatar `sizes.<size>.properties.border-size` / `border-color` (owned by the style)

const DUPLICATE_PROPERTY_OWNERS: string[][] = [
  ['button', 'variants', 'styles', 'text', 'properties', 'colors', 'layers', 'layer-3'],
  ...['default', 'small'].flatMap((size) =>
    ['min-width', 'horizontal-padding'].map((key) => [
      'button',
      'variants',
      'sizes',
      size,
      'properties',
      key,
    ]),
  ),
  ...['small', 'default', 'large'].flatMap((size) =>
    ['border-size', 'border-color'].map((key) => [
      'avatar',
      'variants',
      'sizes',
      size,
      'properties',
      key,
    ]),
  ),
]

/**
 * ui-kit: delete the duplicate property definitions listed above. Idempotent — an absent key is
 * left alone — and removal only, so it never adds or rewrites a value.
 */
export function removeDuplicatePropertyOwnersTo2_2(root: JsonObject): JsonObject {
  const components = objectAt(getJsonPath(root['ui-kit'] ?? root, ['components']))
  if (!components) return root

  for (const path of DUPLICATE_PROPERTY_OWNERS) {
    const parent = getJsonPath(components, path.slice(0, -1))
    if (isJsonObject(parent)) delete parent[path[path.length - 1]]
  }

  stampVersion(root)
  return root
}

/**
 * Deep clones and migrates an imported JSON file to the current (2.x) structure.
 * Applies string rules to every file; applies file-type-specific structural
 * migrations when `fileType` is provided. Structural passes are idempotent.
 */
export function migrateImportedJson(
  data: JsonObject,
  fileType?: 'tokens' | 'brand' | 'uikit',
): JsonObject {
  const migrated = applyStringRulesToObject(data)
  if (fileType === 'brand')
    return migrateInteractiveElementTo2_1(migrateBrandTo2x(renameBrandThemesToModes(migrated)))
  if (fileType === 'uikit')
    return removeDuplicatePropertyOwnersTo2_2(
      repointInteractiveRefsTo2_1(migrateUikitTo2x(migrated)),
    )
  if (fileType === 'tokens') return repairCorruptedGoogleFontsUrls(migrated)
  return migrated
}

/**
 * Repoint ui-kit `{brand.fonts.<role>}` references onto a role the brand actually defines.
 *
 * `brand.fonts` is an open, ordinal list (primary, secondary, tertiary, …) sized by how many
 * typefaces the brand uses — a single-typeface brand legitimately has only `primary`. The
 * ui-kit template, authored against the multi-font default brand, references `secondary` in
 * places; whenever a template default survives (a value with no 1.x source path, see
 * `overlayOldUikit`) that reference can point at a role the imported brand does not have.
 * The result is a dangling cross-file reference that import silently accepts and export then
 * refuses, with no way for the user to fix it in the UI.
 *
 * Missing roles degrade to the first role the brand does define (`primary` in practice), which
 * is the only font guaranteed to exist.
 */
export function reconcileUikitFontRefs(uikitRoot: JsonObject, brandRoot: JsonObject): JsonObject {
  const fonts = objectAt(getJsonPath(brandRoot.brand ?? brandRoot, ['fonts']))
  if (!fonts) return uikitRoot

  const roles = Object.keys(fonts).filter((k) => !k.startsWith('$'))
  if (roles.length === 0) return uikitRoot
  const fallback = roles.includes('primary') ? 'primary' : roles[0]

  const FONT_REF = /^\{brand\.fonts\.([^.}]+)\}$/
  const visit = (node: JsonValue | undefined): void => {
    if (Array.isArray(node)) {
      node.forEach(visit)
      return
    }
    if (!isJsonObject(node)) return
    if (typeof node.$value === 'string') {
      const m = FONT_REF.exec(node.$value.trim())
      if (m && !roles.includes(m[1])) node.$value = `{brand.fonts.${fallback}}`
    }
    for (const [k, v] of Object.entries(node)) {
      if (!k.startsWith('$')) visit(v)
    }
  }
  visit(uikitRoot['ui-kit'] ?? uikitRoot)
  return uikitRoot
}
