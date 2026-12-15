/**
 * Custom Variant Utilities
 *
 * Functions to create, delete, and inspect user-defined component variants
 * inside the recursica_ui-kit.json store slice.
 *
 * Custom variants are tagged with:
 *   $extensions: { "com.recursica.custom": true }
 * so they survive JSON export/import round-trips and can be identified at runtime.
 *
 * Axis category naming mirrors VARIANT_PROP_TO_CATEGORY:
 *   "style"  → stored under variants.styles.<name>
 *   "size"   → stored under variants.sizes.<name>
 *   "layout" → stored under variants.layouts.<name>
 *   "types"  → stored under variants.types.<name>
 *   "states" → stored under variants.states.<name>
 * (i.e. the plural form, matching the uikit JSON structure)
 */

import type { JsonLike } from '../resolvers/tokens'
import { getJsonPath, isJsonObject, type JsonObject, type JsonValue } from '../types/json'

/** Maps singular prop-axis names to their plural JSON category keys. */
const AXIS_TO_CATEGORY: Record<string, string> = {
  style: 'styles',
  size: 'sizes',
  layout: 'layouts',
  types: 'types',
  states: 'states',
  orientation: 'orientation',
  content: 'content',
}

/** Maps arbitrary axis category keys (as stored in uikit JSON) back to toolbar prop names. */
const CATEGORY_TO_AXIS: Record<string, string> = {
  styles: 'style',
  sizes: 'size',
  layouts: 'layout',
  types: 'types',
  states: 'states',
  orientation: 'orientation',
  content: 'content',
}

/** Returns the JSON category key for a toolbar axis prop name. */
export function axisToCategoryKey(axisName: string): string {
  return AXIS_TO_CATEGORY[axisName] ?? axisName
}

/** Returns the toolbar axis prop name for a JSON category key. */
export function categoryKeyToAxis(categoryKey: string): string {
  return CATEGORY_TO_AXIS[categoryKey] ?? categoryKey
}

/**
 * Normalises a user-typed variant name:
 *   - trims surrounding whitespace
 *   - converts spaces to hyphens
 *   - lowercases
 */
export function normalizeVariantName(name: string): string {
  return name.trim().replace(/\s+/g, '-').toLowerCase()
}

/**
 * Validates a proposed variant name (before normalisation).
 * Accepts letters and spaces; spaces are converted to hyphens on confirm.
 * Returns a human-readable error string if invalid, or null if valid.
 */
export function validateVariantName(name: string, existingNames: string[]): string | null {
  if (!name || name.trim().length === 0) {
    return 'Variant name cannot be empty.'
  }
  if (!/^[a-zA-Z][a-zA-Z\s]*$/.test(name)) {
    return 'Name must contain only letters and spaces.'
  }
  const normalised = normalizeVariantName(name)
  if (normalised.length > 48) {
    return 'Name must be 48 characters or fewer.'
  }
  if (existingNames.map((n) => normalizeVariantName(n)).includes(normalised)) {
    return `A variant named "${normalised}" already exists on this axis.`
  }
  return null
}

/**
 * Validates an axis name entered by the user (for zero-variant components).
 */
export function validateAxisName(name: string, existingAxes: string[]): string | null {
  if (!name || name.trim().length === 0) {
    return 'Axis name cannot be empty.'
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
    return 'Name must be lowercase, start with a letter or digit, and contain only letters, digits, and hyphens.'
  }
  if (name.length > 48) {
    return 'Name must be 48 characters or fewer.'
  }
  if (existingAxes.map((n) => n.toLowerCase()).includes(name.toLowerCase())) {
    return `An axis named "${name}" already exists on this component.`
  }
  return null
}

/** `value` when it is a JSON object, otherwise undefined. */
const asObject = (value: JsonValue | undefined): JsonObject | undefined =>
  isJsonObject(value) ? value : undefined

/** Whether a variant entry carries the custom-variant tag. */
const isTaggedCustom = (variant: JsonValue | undefined): boolean =>
  getJsonPath(variant, ['$extensions', 'com.recursica.custom']) === true

/** Returns the components map from a uikit JSON object. */
function getComponents(uikit: JsonLike): JsonObject {
  return asObject(getJsonPath(uikit, ['ui-kit', 'components'])) ?? asObject(uikit.components) ?? {}
}

/** Returns the component entry for the given key, or undefined. */
function getComponent(uikit: JsonLike, componentKey: string): JsonObject | undefined {
  return asObject(getComponents(uikit)[componentKey])
}

/** Navigates to or creates the variants object under the given axis category. */
function getOrCreateVariantsCategory(component: JsonObject, axisCategory: string): JsonObject {
  const variants = asObject(component.variants) ?? {}
  component.variants = variants
  const category = asObject(variants[axisCategory]) ?? {}
  variants[axisCategory] = category
  return category
}

/**
 * Deep-clones a source variant branch and inserts it as a new variant.
 *
 * If sourceVariantName is empty string (zero-variant component), creates an
 * empty variant with placeholder properties instead of cloning.
 *
 * Returns the updated uikit JSON (mutates the passed object — same pattern as updateUIKitValue).
 */
export function cloneVariantInUIKit(
  uikit: JsonLike,
  componentKey: string,
  /** Plural category key, e.g. "styles", "sizes" */
  axisCategory: string,
  sourceVariantName: string,
  newVariantName: string,
): JsonLike {
  // Deep-clone before mutating so the module-import singleton is never dirty.
  // varsStore initialises state.uikit as the same object reference as the static
  // import, so mutating it in-place would also corrupt the 'original' used by
  // jsonExport.ts for the diff view.
  const cloned: JsonLike = JSON.parse(JSON.stringify(uikit))

  const component = getComponent(cloned, componentKey)
  if (!component) {
    throw new Error(`[cloneVariantInUIKit] Component "${componentKey}" not found in uikit.`)
  }

  const categorized = getOrCreateVariantsCategory(component, axisCategory)

  const sourceVariant = sourceVariantName ? asObject(categorized[sourceVariantName]) : undefined
  // Deep-clone the source variant; a zero-variant component or missing source gets a minimal shell
  const newVariantData: JsonObject = sourceVariant
    ? JSON.parse(JSON.stringify(sourceVariant))
    : { properties: {} }

  // Tag as custom
  const extensions = asObject(newVariantData.$extensions) ?? {}
  extensions['com.recursica.custom'] = true
  newVariantData.$extensions = extensions

  // Lowercase the key — the resolver's toCssVarName lowercases all path segments,
  // so the JSON key must match to avoid CSS var name mismatches.
  const variantKey = newVariantName.toLowerCase()
  categorized[variantKey] = newVariantData

  return cloned
}

/**
 * Removes a custom variant from the uikit JSON.
 * Throws if the variant is not tagged as custom (safety guard).
 */
export function deleteCustomVariant(
  uikit: JsonLike,
  componentKey: string,
  axisCategory: string,
  variantName: string,
): JsonLike {
  // Deep-clone before mutating to protect the module-import singleton.
  const cloned: JsonLike = JSON.parse(JSON.stringify(uikit))

  const component = getComponent(cloned, componentKey)
  if (!component) {
    throw new Error(`[deleteCustomVariant] Component "${componentKey}" not found in uikit.`)
  }

  const categorized = asObject(getJsonPath(component, ['variants', axisCategory]))
  if (!categorized || !categorized[variantName]) {
    throw new Error(
      `[deleteCustomVariant] Variant "${variantName}" not found in ${componentKey}.variants.${axisCategory}.`,
    )
  }

  if (!getJsonPath(categorized, [variantName, '$extensions', 'com.recursica.custom'])) {
    throw new Error(
      `[deleteCustomVariant] Variant "${variantName}" on ${componentKey}.${axisCategory} is not a custom variant.`,
    )
  }

  delete categorized[variantName]
  return cloned
}

/**
 * Renames a custom variant (changes its JSON key) while preserving its data and position.
 * Throws if the variant is not tagged as custom, or if the new name collides with an existing
 * variant on the same axis. A no-op (returns a clone) when the normalized name is unchanged.
 */
export function renameCustomVariant(
  uikit: JsonLike,
  componentKey: string,
  axisCategory: string,
  oldName: string,
  newName: string,
): JsonLike {
  // Deep-clone before mutating to protect the module-import singleton.
  const cloned: JsonLike = JSON.parse(JSON.stringify(uikit))

  const component = getComponent(cloned, componentKey)
  if (!component) {
    throw new Error(`[renameCustomVariant] Component "${componentKey}" not found in uikit.`)
  }

  const variants = asObject(component.variants)
  const categorized = asObject(variants?.[axisCategory])
  if (!variants || !categorized || !categorized[oldName]) {
    throw new Error(
      `[renameCustomVariant] Variant "${oldName}" not found in ${componentKey}.variants.${axisCategory}.`,
    )
  }

  if (!getJsonPath(categorized, [oldName, '$extensions', 'com.recursica.custom'])) {
    throw new Error(
      `[renameCustomVariant] Variant "${oldName}" on ${componentKey}.${axisCategory} is not a custom variant.`,
    )
  }

  // Lowercase the key to match the resolver's toCssVarName lowercasing (same rule as cloning).
  const newKey = newName.toLowerCase()
  if (newKey === oldName) return cloned

  if (categorized[newKey]) {
    throw new Error(
      `[renameCustomVariant] A variant named "${newKey}" already exists on ${componentKey}.${axisCategory}.`,
    )
  }

  // Rebuild the category object so the renamed key keeps its original position (dropdown order),
  // rather than being appended at the end.
  const rebuilt: JsonObject = {}
  for (const [k, v] of Object.entries(categorized)) {
    rebuilt[k === oldName ? newKey : k] = v
  }
  variants[axisCategory] = rebuilt

  return cloned
}

/**
 * Lists all custom variants for a component across all axes.
 * Returns an array of { axis (toolbar prop name), axisCategory (JSON key), name }.
 */
export function listCustomVariants(
  uikit: JsonLike,
  componentKey: string,
): Array<{ axis: string; axisCategory: string; name: string }> {
  const variants = asObject(getComponent(uikit, componentKey)?.variants)
  if (!variants) return []

  const result: Array<{ axis: string; axisCategory: string; name: string }> = []

  for (const [axisCategory, variantsObj] of Object.entries(variants)) {
    if (!isJsonObject(variantsObj)) continue
    for (const [variantName, variantData] of Object.entries(variantsObj)) {
      if (variantName.startsWith('$')) continue
      if (isTaggedCustom(variantData)) {
        result.push({
          axis: categoryKeyToAxis(axisCategory),
          axisCategory,
          name: variantName,
        })
      }
    }
  }

  return result
}

/**
 * Returns whether a specific variant is user-created.
 */
export function isCustomVariant(
  uikit: JsonLike,
  componentKey: string,
  axisCategory: string,
  variantName: string,
): boolean {
  const component = getComponent(uikit, componentKey)
  return isTaggedCustom(getJsonPath(component, ['variants', axisCategory, variantName]))
}

/**
 * Returns the existing variant names for a given axis on a component.
 * Returns [] if the axis or component doesn't exist.
 */
export function getExistingVariantNames(
  uikit: JsonLike,
  componentKey: string,
  axisCategory: string,
): string[] {
  const component = getComponent(uikit, componentKey)
  const categorized = getJsonPath(component, ['variants', axisCategory])
  if (!isJsonObject(categorized)) return []
  return Object.keys(categorized).filter((k) => !k.startsWith('$'))
}

/**
 * Returns the existing axis category keys on a component (e.g. ["styles", "sizes"]).
 */
export function getExistingAxes(uikit: JsonLike, componentKey: string): string[] {
  const variants = asObject(getComponent(uikit, componentKey)?.variants)
  if (!variants) return []
  return Object.keys(variants).filter((k) => !k.startsWith('$'))
}
