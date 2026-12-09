/**
 * Utilities for parsing component structure from recursica_ui-kit.json
 */

import uikitJson from '../../../../recursica_ui-kit.json'
import { toCssVarName } from '../../../components/utils/cssVarNames'
import { getVarsStore } from '../../../core/store/varsStore'
import { readCssVar } from '../../../core/css/readCssVar'

export interface ComponentVariant {
  propName: string // e.g., "color", "size"
  variants: string[] // e.g., ["solid", "text", "outline"]
}

export interface ComponentProp {
  name: string // e.g., "font-size", "border-radius"
  category: string // e.g., "color", "size", or root level
  type: string // e.g., "color", "dimension", "number"
  cssVar: string
  path: string[] // Path in JSON structure
  isVariantSpecific: boolean // Whether this prop is under a variant
  variantProp?: string // If variant-specific, which variant prop (e.g., "color", "size")
  hoverProp?: ComponentProp // If there's a corresponding "-hover" prop, reference it here
  trackSelectedProp?: ComponentProp // For combined "track" prop, reference to track-selected
  trackUnselectedProp?: ComponentProp // For combined "track" prop, reference to track-unselected
  thumbProps?: Map<string, ComponentProp> // For combined "thumb" prop, map of all thumb-related props
  borderProps?: Map<string, ComponentProp> // For combined "border" prop, map of all border-related props
  propertyType?: 'slider' | 'select' | 'color' | 'text' // Custom property type override
  range?: [number, number] // For slider
  step?: number // For slider
  sourceComponent?: string // Component key in recursica_ui-kit.json where this prop actually lives (for cross-component references)
  defaultValue?: string // Default option value for virtual props backed by $extensions.recursica.component.selected-variants
}

export interface ComponentStructure {
  variants: ComponentVariant[]
  props: ComponentProp[]
}

/**
 * Maps toolbar variant prop names to the corresponding category key used in UIKit paths.
 * e.g., toolbar uses "style" but UIKit paths use "styles"
 */
export const VARIANT_PROP_TO_CATEGORY: Record<string, string> = {
  'selection-states': 'selection-states',
  appearance: 'appearance',
  style: 'styles',
  size: 'sizes',
  layout: 'layouts',
  types: 'types',
  states: 'states',
  orientation: 'orientation',
  content: 'content',
  color: 'styles', // legacy mapping
}

/**
 * Variant axes that are preview/display toggles — they control how the demo is laid out rather
 * than a design-token variant of the component. These render as a switch in the preview header
 * (next to the title), not in the toolbar's Variants list.
 */
export const DISPLAY_TOGGLE_VARIANTS = new Set<string>(['fill-width'])
export const isDisplayToggleVariant = (propName: string): boolean =>
  DISPLAY_TOGGLE_VARIANTS.has(propName)

/**
 * Checks if a prop's path matches a specific variant by verifying the variant name
 * appears at the correct structural position (right after the category key).
 *
 * This avoids false positives when a variant name collides with a prop name.
 * e.g., variant "text" should NOT match a prop named "text" in the solid variant's path:
 *   [variants, styles, solid, properties, colors, layer-0, text] — "text" here is a prop name, not the variant
 */
export function pathMatchesVariant(
  path: string[],
  variantProp: string,
  variantName: string,
): boolean {
  const categoryKey = VARIANT_PROP_TO_CATEGORY[variantProp]
  if (!categoryKey) {
    // Unknown variant prop — fall back to simple inclusion check
    return path.includes(variantName)
  }
  // Find the category key in the path and check if the variant name follows it
  for (let i = 0; i < path.length - 1; i++) {
    if (path[i] === categoryKey && path[i + 1] === variantName) {
      return true
    }
  }
  return false
}

/**
 * Converts kebab-case to sentence case
 * e.g., "border-radius" -> "Border radius"
 */
export function toSentenceCase(str: string): string {
  return str
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Parses a component's structure from recursica_ui-kit.json.
 * Pass uikitOverride to use the live store JSON instead of the static import
 * (required so runtime-created custom variants appear in the dropdown).
 */
export function parseComponentStructure(
  componentName: string,
  uikitOverride?: any,
): ComponentStructure {
  let componentKey = componentName.toLowerCase().replace(/\s+/g, '-')
  if (componentKey === 'checkbox-group-item') componentKey = 'checkbox-item'
  if (componentKey === 'radio-button-group-item') componentKey = 'radio-button-item'
  if (componentKey === 'switch-group-item') componentKey = 'switch-item'
  if (componentKey === 'switchitem') componentKey = 'switch-item'
  if (componentKey === 'hover-card-/-popover') componentKey = 'hover-card-popover'
  // Always prefer the live store uikit so custom variants created by cloneVariantInUIKit
  // (which deep-clones, making state.uikit diverge from the static module singleton) are
  // visible to all call sites that don't explicitly pass an override.
  const liveUikit = (() => {
    try {
      return getVarsStore().getState().uikit
    } catch {
      return null
    }
  })()
  const uikitRoot: any = uikitOverride ?? liveUikit ?? uikitJson
  const components = uikitRoot?.['ui-kit']?.components || uikitRoot?.components || {}
  const component = components[componentKey]

  if (!component) {
    return { variants: [], props: [] }
  }

  const variants: ComponentVariant[] = []
  const props: ComponentProp[] = []
  const seenVariants = new Set<string>()

  /**
   * Traverses the component structure to find variants and props
   */
  function traverse(obj: any, prefix: string[], variantProp?: string): void {
    if (obj == null || typeof obj !== 'object') return

    Object.entries(obj).forEach(([key, value]) => {
      if (key.startsWith('$')) return

      const currentPath = [...prefix, key]

      // Check if this is a "properties" node at component level (for Switch which has properties.colors)
      if (
        key === 'properties' &&
        typeof value === 'object' &&
        value !== null &&
        !('$value' in value)
      ) {
        // For Switch: properties.colors is at component level (not under variants)
        // Continue traversing into properties
        traverse(value, currentPath, variantProp)
        return
      }

      // Check if this key is a category container (styles, sizes, layouts, orientation, fill-width, types, states) when traversing nested variants
      // This handles cases like variants.layouts.stacked.variants.sizes where we traverse directly into the nested variants object
      const isCategoryContainer =
        (key === 'styles' ||
          key === 'sizes' ||
          key === 'layouts' ||
          key === 'orientation' ||
          key === 'fill-width' ||
          key === 'types' ||
          key === 'states' ||
          key === 'content' ||
          key === 'selection-states' ||
          key === 'appearance') &&
        typeof value === 'object' &&
        value !== null &&
        !('$value' in value) &&
        variantProp !== undefined // Only check this when we're inside a variant

      if (isCategoryContainer) {
        // This is a category container inside nested variants (e.g., sizes inside layouts.stacked.variants)
        const categoryKey = key
        const categoryObj = value
        const variantNames = Object.keys(categoryObj).filter((k) => !k.startsWith('$'))

        if (variantNames.length > 0) {
          const finalPropName =
            categoryKey === 'styles'
              ? 'style'
              : categoryKey === 'sizes'
                ? 'size'
                : categoryKey === 'layouts'
                  ? 'layout'
                  : categoryKey === 'orientation'
                    ? 'orientation'
                    : categoryKey === 'fill-width'
                      ? 'fill-width'
                      : categoryKey === 'types'
                        ? 'types'
                        : categoryKey === 'states'
                          ? 'states'
                          : categoryKey === 'content'
                            ? 'content'
                            : categoryKey
          const isNestedSize = finalPropName === 'size' && variantProp === 'layout'
          const shouldAdd = isNestedSize || !seenVariants.has(finalPropName)

          if (shouldAdd) {
            if (!isNestedSize) {
              seenVariants.add(finalPropName)
            }

            const existingVariant = variants.find((v) => v.propName === finalPropName)
            if (existingVariant) {
              const mergedVariants = Array.from(
                new Set([...existingVariant.variants, ...variantNames]),
              )
              existingVariant.variants = mergedVariants
            } else {
              variants.push({
                propName: finalPropName,
                variants: variantNames,
              })
            }
          }
        }

        // Traverse each variant value inside the category, explicitly handling
        // properties and nested variants children (same pattern as categoryKeys.forEach).
        // Calling traverse(categoryObj, ...) directly fails because individual variant
        // value keys (e.g. 'horizontal', 'vertical') don't match any special-case in traverse.
        const variantPropName =
          categoryKey === 'styles'
            ? 'style'
            : categoryKey === 'sizes'
              ? 'size'
              : categoryKey === 'layouts'
                ? 'layout'
                : categoryKey === 'orientation'
                  ? 'orientation'
                  : categoryKey === 'fill-width'
                    ? 'fill-width'
                    : categoryKey === 'types'
                      ? 'types'
                      : categoryKey === 'states'
                        ? 'states'
                        : categoryKey === 'content'
                          ? 'content'
                          : categoryKey
        const allCategoryKeys = [
          'styles',
          'sizes',
          'layouts',
          'orientation',
          'fill-width',
          'types',
          'states',
          'content',
          'selection-states',
          'appearance',
        ]
        Object.keys(categoryObj)
          .filter((k) => !k.startsWith('$'))
          .forEach((variantKey) => {
            const variantObj = (categoryObj as any)[variantKey]
            if (!variantObj || typeof variantObj !== 'object') return
            const variantPath = [...currentPath, variantKey]
            if ('variants' in variantObj && typeof variantObj.variants === 'object') {
              const nestedVariantsObj = variantObj.variants
              const nestedCategoryKeys = Object.keys(nestedVariantsObj).filter(
                (k) => !k.startsWith('$') && allCategoryKeys.includes(k),
              )
              if (nestedCategoryKeys.length > 0) {
                traverse(nestedVariantsObj, [...variantPath, 'variants'], variantPropName)
              }
              if ('properties' in variantObj && typeof variantObj.properties === 'object') {
                traverse(variantObj.properties, [...variantPath, 'properties'], variantPropName)
              }
            } else if ('properties' in variantObj && typeof variantObj.properties === 'object') {
              traverse(variantObj.properties, [...variantPath, 'properties'], variantPropName)
            } else {
              traverse(variantObj, variantPath, variantPropName)
            }
          })
        return
      }

      // Check if this is a "variants" node
      if (
        key === 'variants' &&
        typeof value === 'object' &&
        value !== null &&
        !('$value' in value)
      ) {
        // Check if this variants object contains category containers (styles, sizes, layouts, types, states)
        // NEW STRUCTURE: variants.styles.solid or variants.sizes.default or variants.layouts.stacked-left or variants.types.help or variants.states.default
        // Also handles nested: variants.layouts.side-by-side.variants.sizes.default
        const categoryKeys = Object.keys(value).filter(
          (k) =>
            !k.startsWith('$') &&
            (k === 'styles' ||
              k === 'sizes' ||
              k === 'layouts' ||
              k === 'types' ||
              k === 'states' ||
              k === 'orientation' ||
              k === 'fill-width' ||
              k === 'content' ||
              k === 'selection-states' ||
              k === 'appearance'),
        )

        if (categoryKeys.length > 0) {
          // NEW STRUCTURE: variants.styles, variants.sizes, and variants.layouts are category containers
          // Extract variants from each category, not the category names themselves
          categoryKeys.forEach((categoryKey) => {
            const categoryObj = (value as any)[categoryKey]
            if (categoryObj && typeof categoryObj === 'object' && !('$value' in categoryObj)) {
              // Extract variant names from inside this category (e.g., "solid", "text", "outline" from styles)
              const variantNames = Object.keys(categoryObj).filter((k) => !k.startsWith('$'))

              if (variantNames.length > 0) {
                // Determine prop name based on category
                const finalPropName =
                  categoryKey === 'styles'
                    ? 'style'
                    : categoryKey === 'sizes'
                      ? 'size'
                      : categoryKey === 'layouts'
                        ? 'layout'
                        : categoryKey === 'orientation'
                          ? 'orientation'
                          : categoryKey === 'fill-width'
                            ? 'fill-width'
                            : categoryKey === 'types'
                              ? 'types'
                              : categoryKey === 'states'
                                ? 'states'
                                : categoryKey === 'content'
                                  ? 'content'
                                  : categoryKey

                // For nested variants (e.g., size inside layout), check if we should add it
                // If we're already inside a layout variant, and this is a size category, add it
                // Otherwise, only add if we haven't seen this finalPropName before
                const isNestedSize = finalPropName === 'size' && variantProp === 'layout'
                const shouldAdd = isNestedSize || !seenVariants.has(finalPropName)

                if (shouldAdd) {
                  // For nested size variants, don't add to seenVariants so we can merge from multiple layouts
                  if (!isNestedSize) {
                    seenVariants.add(finalPropName)
                  }

                  // Check if we already have a variant entry for this propName (for nested variants)
                  const existingVariant = variants.find((v) => v.propName === finalPropName)
                  if (existingVariant) {
                    // Merge variant names, keeping unique values
                    const mergedVariants = Array.from(
                      new Set([...existingVariant.variants, ...variantNames]),
                    )
                    existingVariant.variants = mergedVariants
                  } else {
                    variants.push({
                      propName: finalPropName,
                      variants: variantNames,
                    })
                  }
                }
              }
            }
          })

          // Continue traversing with appropriate variant prop names
          categoryKeys.forEach((categoryKey) => {
            const categoryObj = (value as any)[categoryKey]
            const variantPropName =
              categoryKey === 'styles'
                ? 'style'
                : categoryKey === 'sizes'
                  ? 'size'
                  : categoryKey === 'layouts'
                    ? 'layout'
                    : categoryKey === 'types'
                      ? 'types'
                      : categoryKey === 'states'
                        ? 'states'
                        : categoryKey === 'content'
                          ? 'content'
                          : categoryKey
            if (categoryObj && typeof categoryObj === 'object') {
              // Traverse each variant within the category
              Object.keys(categoryObj).forEach((variantKey) => {
                if (variantKey.startsWith('$')) return
                const variantObj = (categoryObj as any)[variantKey]
                if (variantObj && typeof variantObj === 'object') {
                  // Check if variant has nested "variants" key first (for nested variant structures)
                  if ('variants' in variantObj && typeof variantObj.variants === 'object') {
                    // Nested variants: variants.layouts.side-by-side.variants.sizes
                    // OR: variants.styles.text.variants.solid (Avatar case)
                    const nestedVariantsPath = [...currentPath, categoryKey, variantKey, 'variants']
                    const nestedVariantsObj = variantObj.variants

                    // Check if nested variants contain category containers (styles, sizes, layouts, orientation, fill-width, types, states, content)
                    const nestedCategoryKeys = Object.keys(nestedVariantsObj).filter(
                      (k) =>
                        !k.startsWith('$') &&
                        (k === 'styles' ||
                          k === 'sizes' ||
                          k === 'layouts' ||
                          k === 'orientation' ||
                          k === 'fill-width' ||
                          k === 'types' ||
                          k === 'states' ||
                          k === 'content' ||
                          k === 'selection-states' ||
                          k === 'appearance'),
                    )

                    if (nestedCategoryKeys.length > 0) {
                      // Nested variants with category containers: variants.layouts.side-by-side.variants.sizes
                      // or variants.styles.text.variants.types (Avatar appearance type)
                      traverse(nestedVariantsObj, nestedVariantsPath, variantPropName)
                    }

                    // Also traverse any properties if they exist
                    if ('properties' in variantObj && typeof variantObj.properties === 'object') {
                      traverse(
                        variantObj.properties,
                        [...currentPath, categoryKey, variantKey, 'properties'],
                        variantPropName,
                      )
                    }
                  } else if (
                    'properties' in variantObj &&
                    typeof variantObj.properties === 'object'
                  ) {
                    // New structure: variants.styles.solid.properties.colors...
                    traverse(
                      variantObj.properties,
                      [...currentPath, categoryKey, variantKey, 'properties'],
                      variantPropName,
                    )
                  } else {
                    // Old structure or nested variants: traverse directly
                    traverse(variantObj, [...currentPath, categoryKey, variantKey], variantPropName)
                  }
                }
              })
            }
          })

          // Also traverse any other keys that aren't styles/sizes/layouts (for backward compatibility)
          const otherKeys = Object.keys(value).filter(
            (k) =>
              !k.startsWith('$') &&
              k !== 'styles' &&
              k !== 'sizes' &&
              k !== 'layouts' &&
              k !== 'orientation' &&
              k !== 'fill-width' &&
              k !== 'types' &&
              k !== 'states' &&
              k !== 'content',
          )
          otherKeys.forEach((otherKey) => {
            const otherObj = (value as any)[otherKey]
            if (otherObj && typeof otherObj === 'object') {
              // For backward compatibility, treat direct variants as style variants
              const variantPropName = variantProp || 'style'
              traverse(otherObj, [...currentPath, otherKey], variantPropName)
            }
          })
          return // Early return to avoid processing as old structure
        } else {
          // OLD STRUCTURE: direct variants without a category container key
          // (e.g., legacy variants.solid or variants.text without a styles/sizes/types wrapper)
          const variantNames = Object.keys(value).filter((k) => !k.startsWith('$'))
          if (variantNames.length > 0) {
            const finalPropName = variantProp || 'color'
            if (!seenVariants.has(finalPropName)) {
              seenVariants.add(finalPropName)
              variants.push({ propName: finalPropName, variants: variantNames })
            }
          }
          traverse(value, currentPath, variantProp || 'color')
        }
        return // Early return after handling variants
      }

      // Check for a recursica.component extension token:
      // has $value (component group ref) but no $type — emit one virtual prop per selected-variants key.
      if (value && typeof value === 'object' && '$value' in value && !('$type' in value)) {
        const extComp = (value as any)['$extensions']?.['recursica.component']
        if (extComp && typeof extComp === 'object') {
          const selectedVariants = (extComp['selected-variants'] ?? {}) as Record<string, unknown>
          const mode =
            typeof document !== 'undefined'
              ? ((document.documentElement.getAttribute('data-theme-mode') as
                  'light' | 'dark' | null) ?? 'light')
              : 'light'
          for (const [dimKey, dimRef] of Object.entries(selectedVariants)) {
            if (typeof dimRef !== 'string') continue
            const leafMatch = /\.([^.}]+)\}$/.exec(dimRef)
            const defaultVal = leafMatch ? leafMatch[1] : dimRef
            const childPropName = `${key}-${dimKey}`
            const fullPath = ['components', componentKey, 'properties', key, dimKey]
            const cssVar = toCssVarName(fullPath.join('.'), mode)
            props.push({
              name: childPropName,
              category: 'size',
              type: 'string',
              cssVar,
              path: ['properties', key, dimKey],
              isVariantSpecific: false,
              defaultValue: defaultVal,
            })
          }
          return // Do not recurse into this token node
        }
      }

      // Check if this is a value object with $type (or $extensions['recursica.type']) and $value.
      // Elevation tokens were migrated from $type:"elevation" to $extensions['recursica.type']:"elevation"
      // so we must resolve the effective type from whichever location carries it.
      const hasValue = value && typeof value === 'object' && '$value' in value
      const dtcgType = hasValue ? (value as any).$type : undefined
      const extType =
        hasValue && !dtcgType
          ? ((value as any)['$extensions']?.['recursica.type'] as string | undefined)
          : undefined
      const effectiveType = dtcgType ?? extType
      if (hasValue && effectiveType) {
        // Skip if this is a variant value (e.g., "small", "default", "large" inside size.variants)
        // Variant values should not be treated as props - they're the variant options themselves
        // Check if the immediate parent in the path is "variants"
        const isDirectVariantValue = prefix.length > 0 && prefix[prefix.length - 1] === 'variants'

        if (isDirectVariantValue) {
          if (effectiveType && '$value' in value) {
            traverse(value, currentPath, variantProp)
            return
          }
        }

        const type = effectiveType
        const fullPath = ['components', componentKey, ...currentPath]
        // Read mode from document to generate mode-specific CSS var names
        const mode =
          typeof document !== 'undefined'
            ? ((document.documentElement.getAttribute('data-theme-mode') as
                'light' | 'dark' | null) ?? 'light')
            : 'light'
        const cssVar = toCssVarName(fullPath.join('.'), mode)

        // Determine if this is variant-specific
        // A prop is variant-specific if "variants" appears in its path
        const isVariantSpecific = currentPath.includes('variants')

        // In new structure, variantProp is already set correctly (e.g., style, types, size, orientation)
        let variantPropName: string | undefined = undefined
        if (isVariantSpecific && variantProp) {
          variantPropName = variantProp
        }

        // Determine category - in new structure, "colors" can be:
        // 1. Inside variants.properties: ['variants', 'styles', 'solid', 'properties', 'colors', 'layer-0', 'background-color']
        // 2. Inside component properties: ['properties', 'colors', 'layer-0', 'thumb-selected'] (Switch)
        // 3. Size properties: ['variants', 'sizes', 'default', 'properties', 'height'] or ['properties', 'border-radius']
        let category = prefix[0] || 'root'
        if (currentPath.includes('colors') || type === 'color') {
          category = 'colors'
        } else if (currentPath.includes('size') || currentPath.includes('sizes')) {
          category = 'size'
        } else if (prefix.includes('properties') && !currentPath.includes('colors')) {
          // Component-level properties (not colors) - default to size category
          category = 'size'
        }

        props.push({
          name: key,
          category,
          type,
          cssVar,
          path: currentPath,
          isVariantSpecific,
          variantProp: variantPropName,
        })
      } else {
        // Continue traversing - this is an object (not a value)
        // In new structure, variant values like "solid" are objects containing "color"

        // Special case: Check if this is a text property group (text, header-text, content-text, label-text, optional-text, supporting-text, min-max-label, read-only-value, value, placeholder)
        // Text property groups are objects containing text-related properties (font-family, font-size, etc.)
        // We need to create a prop for the parent group so it shows up in the toolbar
        // Keep in sync with ComponentToolbar's TEXT_GROUP_NAMES — both must recognise the same
        // text-style groups (this list decides which groups become a single 'text-group' prop;
        // that one decides which config keys resolve to them). Covers every font-* group in
        // recursica_ui-kit.json (e.g. title-text / timestamp-text / active-text / input-text).
        const textPropertyGroupNames = [
          'text',
          'header-text',
          'content-text',
          'label-text',
          'optional-text',
          'supporting-text',
          'min-max-label',
          'read-only-value',
          'placeholder',
          'active-text',
          'inactive-text',
          'description-text',
          'title-text',
          'timestamp-text',
          'selected-text',
          'unselected-text',
          'step-number-text',
          'input-text',
          'text-style',
          'sorted-text-style',
          'unsorted-text-style',
          'currency-style',
        ]
        const isTextPropertyGroup =
          textPropertyGroupNames.includes(key.toLowerCase()) &&
          typeof value === 'object' &&
          value !== null &&
          !('$type' in value) &&
          prefix.includes('properties')

        if (isTextPropertyGroup) {
          // Check if this object contains text-related properties
          const textPropertyNames = [
            'font-family',
            'font-size',
            'font-weight',
            'letter-spacing',
            'line-height',
            'text-decoration',
            'text-transform',
            'font-style',
          ]
          const hasTextProperties = textPropertyNames.some(
            (textPropName) => (value as any)[textPropName] !== undefined,
          )

          if (hasTextProperties) {
            // Create a prop for the text property group itself
            // Use a special type 'text-group' to identify it
            const fullPath = ['components', componentKey, ...currentPath]
            // Read mode from document to generate mode-specific CSS var names
            const mode =
              typeof document !== 'undefined'
                ? ((document.documentElement.getAttribute('data-theme-mode') as
                    'light' | 'dark' | null) ?? 'light')
                : 'light'
            const cssVar = toCssVarName(fullPath.join('.'), mode)

            // Variant-specific iff "variants" appears in the path (same rule as regular props);
            // a text group under variants.sizes.<size> is size-specific, etc.
            const textIsVariantSpecific = currentPath.includes('variants')

            props.push({
              name: key,
              category: 'size', // Text properties are component-level, use 'size' category
              type: 'text-group', // Special type to identify text property groups
              cssVar, // This will be the base CSS var path, individual properties will have their own vars
              path: currentPath,
              isVariantSpecific: textIsVariantSpecific,
              variantProp: textIsVariantSpecific ? variantProp : undefined,
            })
          }
        }

        // Special case: Check if this is an elevation property with layer-specific values
        // Elevation can be structured as: elevation: { layer-0: { $type: "elevation", $value: "..." }, ... }
        // We need to create a prop for "elevation" itself so it shows up in the toolbar
        const isElevationProperty =
          key.toLowerCase() === 'elevation' &&
          typeof value === 'object' &&
          value !== null &&
          !('$type' in value) &&
          prefix.includes('properties')

        if (isElevationProperty) {
          // Check if this object contains layer-specific elevation values (layer-0, layer-1, etc.)
          const layerKeys = Object.keys(value).filter((k) => k.startsWith('layer-'))
          const hasLayerElevations =
            layerKeys.length > 0 &&
            layerKeys.every((layerKey) => {
              const layerValue = (value as any)[layerKey]
              if (!layerValue || typeof layerValue !== 'object' || !('$value' in layerValue))
                return false
              return (
                layerValue.$type === 'elevation' ||
                layerValue['$extensions']?.['recursica.type'] === 'elevation'
              )
            })

          if (hasLayerElevations) {
            // Create a prop for elevation itself
            // Use the first layer's elevation as the base CSS var (will be resolved per layer at runtime)
            const firstLayerKey = layerKeys[0]
            const fullPath = ['components', componentKey, ...currentPath, firstLayerKey]
            // Read mode from document to generate mode-specific CSS var names
            const mode =
              typeof document !== 'undefined'
                ? ((document.documentElement.getAttribute('data-theme-mode') as
                    'light' | 'dark' | null) ?? 'light')
                : 'light'
            const cssVar = toCssVarName(fullPath.join('.'), mode)

            props.push({
              name: key,
              category: 'size', // Elevation is a component-level property
              type: 'number', // Use 'number' type to match PropControlContent's check for elevation
              cssVar, // This will be resolved per layer at runtime
              path: currentPath,
              isVariantSpecific: false,
              variantProp: undefined,
            })
          }
        }

        traverse(value, currentPath, variantProp)
      }
    })
  }

  traverse(component, [])

  // For checkbox-item, also include base checkbox props
  // since size/border/colors now live on the base checkbox component
  if (componentKey === 'checkbox-item') {
    const baseCheckbox = components['checkbox']
    if (baseCheckbox) {
      const baseStructure = parseComponentStructure('checkbox')
      // Add base checkbox props that aren't already defined on checkbox-item
      for (const baseProp of baseStructure.props) {
        // A property is unique by its full path in the JSON tree, not just its name.
        // Checking only by name causes layers 1, 2, 3 to be skipped because layer 0 was already added.
        const exists = props.some((p) => p.path.join('.') === baseProp.path.join('.'))
        if (!exists) {
          props.push({ ...baseProp, sourceComponent: 'checkbox' })
        }
      }
    }
  }

  // For radio-button-item, also include base radio-button props
  // since size/border/colors now live on the base radio-button component
  if (componentKey === 'radio-button-item') {
    const baseRadio = components['radio-button']
    if (baseRadio) {
      const baseStructure = parseComponentStructure('radio-button')
      // Add base radio-button props that aren't already defined on radio-button-item
      for (const baseProp of baseStructure.props) {
        // A property is unique by its full path in the JSON tree, not just its name.
        const exists = props.some((p) => p.path.join('.') === baseProp.path.join('.'))
        if (!exists) {
          props.push({ ...baseProp, sourceComponent: 'radio-button' })
        }
      }
    }
  }

  // For switch-item, also include base switch props
  // since size/border/colors now live on the base switch component
  if (componentKey === 'switch-item') {
    const baseSwitch = components['switch']
    if (baseSwitch) {
      const baseStructure = parseComponentStructure('switch')
      for (const baseProp of baseStructure.props) {
        const exists = props.some((p) => p.path.join('.') === baseProp.path.join('.'))
        if (!exists) {
          props.push({ ...baseProp, sourceComponent: 'switch' })
        }
      }
    }
  }

  // `-item` components inherit the base component's variant AXES too (e.g. checkbox's `selection-states`),
  // so the selection dropdown + its nested interaction states surface on the item toolbar.
  const ITEM_BASE: Record<string, string> = {
    'checkbox-item': 'checkbox',
    'radio-button-item': 'radio-button',
    'switch-item': 'switch',
  }
  const baseKey = ITEM_BASE[componentKey]
  if (baseKey && components[baseKey]) {
    const baseStructure = parseComponentStructure(baseKey)
    for (const bv of baseStructure.variants) {
      if (bv.propName !== 'states' && !variants.some((v) => v.propName === bv.propName)) {
        variants.push(bv)
      }
    }
  }

  return { variants, props }
}

/**
 * Gets all CSS variables for a component that match the selected variants and layer
 */
export function getComponentCssVarsForVariants(
  componentName: string,
  selectedVariants: Record<string, string>, // e.g., { color: "solid", size: "default" }
  layer: string, // e.g., "layer-0"
): Array<{ cssVar: string; value: string; type: string; prop: ComponentProp }> {
  const structure = parseComponentStructure(componentName)
  const vars: Array<{ cssVar: string; value: string; type: string; prop: ComponentProp }> = []

  structure.props.forEach((prop) => {
    // Skip variant-specific props that don't match selected variants
    if (prop.isVariantSpecific && prop.variantProp) {
      const selectedVariant = selectedVariants[prop.variantProp]
      if (!selectedVariant) return

      // Check if this prop belongs to the selected variant
      // The path should include the variant name
      const variantInPath = prop.path.find((p) => p === selectedVariant)
      if (!variantInPath) return
    }

    // For color props, check if layer matches
    // NEW STRUCTURE: variants.text.variants.solid.colors.layer-0.background
    // Layer comes after "colors" in the path
    if (prop.category === 'colors' && prop.path.includes('layer-')) {
      const layerIndex = prop.path.findIndex((p) => p.startsWith('layer-'))
      if (layerIndex >= 0) {
        const propLayer = prop.path[layerIndex]
        if (propLayer !== layer) return
      }
    }

    const value = readCssVar(prop.cssVar)
    if (value !== undefined) {
      vars.push({
        cssVar: prop.cssVar,
        value,
        type: prop.type,
        prop,
      })
    }
  })

  return vars
}

/**
 * Gets the default values from recursica_ui-kit.json for reset functionality
 */
export function getComponentDefaultValues(componentName: string): Record<string, string> {
  let componentKey = componentName.toLowerCase().replace(/\s+/g, '-')
  if (componentKey === 'checkbox-group-item') componentKey = 'checkbox-item'
  if (componentKey === 'radio-button-group-item') componentKey = 'radio-button-item'
  if (componentKey === 'switch-group-item') componentKey = 'switch-item'
  if (componentKey === 'switchitem') componentKey = 'switch-item'
  if (componentKey === 'hover-card-/-popover') componentKey = 'hover-card-popover'
  const uikitRoot: any = uikitJson
  const components = uikitRoot?.['ui-kit']?.components || {}
  const component = components[componentKey]

  if (!component) return {}

  const defaults: Record<string, string> = {}

  function traverse(obj: any, prefix: string[]): void {
    if (obj == null || typeof obj !== 'object') return

    Object.entries(obj).forEach(([key, value]) => {
      if (key.startsWith('$')) return

      const currentPath = [...prefix, key]

      if (value && typeof value === 'object' && '$value' in value && '$type' in value) {
        const fullPath = ['components', componentKey, ...currentPath]
        // Read mode from document to generate mode-specific CSS var names
        const mode =
          typeof document !== 'undefined'
            ? ((document.documentElement.getAttribute('data-theme-mode') as
                'light' | 'dark' | null) ?? 'light')
            : 'light'
        const cssVar = toCssVarName(fullPath.join('.'), mode)
        const rawValue = (value as any).$value

        // Extract the actual value (could be a token reference)
        let extractedValue: any = rawValue
        if (
          (value as any).$type === 'dimension' &&
          rawValue &&
          typeof rawValue === 'object' &&
          'value' in rawValue
        ) {
          extractedValue = rawValue.value
        }

        // Store the original JSON value (which may be a token reference)
        defaults[cssVar] =
          typeof extractedValue === 'string' && extractedValue.startsWith('{')
            ? extractedValue
            : JSON.stringify(extractedValue)
      } else {
        traverse(value, currentPath)
      }
    })
  }

  traverse(component, [])

  return defaults
}

/**
 * Checks if a dimension property in recursica_ui-kit.json uses a token reference or hardcoded px value
 * @param componentName - The component name (e.g., "Button", "TextField")
 * @param propPath - The path to the property in recursica_ui-kit.json (e.g., ["variants", "sizes", "default", "properties", "horizontal-padding"])
 * @param selectedVariants - Currently selected variants to resolve variant-specific paths
 * @returns 'token' if the property uses a token reference, 'px' if it uses hardcoded px, or null if not found
 */
/**
 * Classify a dimension `{...}` reference as a design token vs a raw px value.
 * Design tokens (`{brand.*}`, `{tokens.*}`) drive the token slider. A `{ui-kit.globals.*}`
 * reference, however, points at a form-field global that itself holds a raw px literal, so the
 * control must be a px slider that matches the global (and stays px after detaching). We follow
 * the ui-kit reference chain and return 'px' when it bottoms out at a `{value, unit}` literal.
 */
function classifyDimensionRef(uikitRoot: any, ref: string, depth = 0): 'token' | 'px' {
  const path = ref.trim().replace(/^\{|\}$/g, '')
  if (depth > 6 || !path.startsWith('ui-kit.')) return 'token'
  let cur: any = uikitRoot
  for (const seg of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return 'token'
    cur = cur[seg]
  }
  if (cur && typeof cur === 'object' && cur.$type === 'dimension') {
    const v = cur.$value
    if (v && typeof v === 'object' && 'unit' in v) return 'px'
    if (typeof v === 'string' && v.trim().startsWith('{'))
      return classifyDimensionRef(uikitRoot, v, depth + 1)
  }
  return 'token'
}

export function getDimensionPropertyType(
  componentName: string,
  propPath: string[],
  selectedVariants: Record<string, string> = {},
  sourceComponent?: string,
): 'token' | 'px' | null {
  try {
    let componentKey = sourceComponent || componentName.toLowerCase().replace(/\s+/g, '-')
    if (componentKey === 'checkbox-group-item') componentKey = 'checkbox-item'
    if (componentKey === 'radio-button-group-item') componentKey = 'radio-button-item'
    if (componentKey === 'switch-group-item') componentKey = 'switch-item'
    if (componentKey === 'switchitem') componentKey = 'switch-item'
    if (componentKey === 'hover-card-/-popover') componentKey = 'hover-card-popover'
    const uikitRoot: any = uikitJson
    const components = uikitRoot?.['ui-kit']?.components || {}
    const component = components[componentKey]

    if (!component) {
      return null
    }

    // Navigate to the property using the path
    let current: any = component
    let startIndex = 0
    if (propPath[0] === 'components') {
      startIndex = 2
    }
    for (let i = startIndex; i < propPath.length; i++) {
      const pathPart = propPath[i]
      if (current == null || typeof current !== 'object') {
        return null
      }

      // Handle variant paths - if we encounter a variant category, use selected variant
      if (
        pathPart === 'styles' ||
        pathPart === 'sizes' ||
        pathPart === 'layouts' ||
        pathPart === 'states' ||
        pathPart === 'types' ||
        pathPart === 'orientation' ||
        pathPart === 'content' ||
        pathPart === 'selection-states' ||
        pathPart === 'appearance'
      ) {
        const variantKey =
          pathPart === 'styles'
            ? 'style'
            : pathPart === 'sizes'
              ? 'size'
              : pathPart === 'layouts'
                ? 'layout'
                : pathPart === 'states'
                  ? 'state'
                  : pathPart === 'types'
                    ? 'type'
                    : pathPart === 'orientation'
                      ? 'orientation'
                      : pathPart === 'content'
                        ? 'content'
                        : pathPart
        const selectedVariant =
          selectedVariants[variantKey] || (pathPart === 'orientation' ? 'horizontal' : 'default')
        const categoryObj = current[pathPart]
        // Use the selected variant if it exists, otherwise fall back to the first available variant
        current =
          categoryObj?.[selectedVariant] ??
          (categoryObj
            ? categoryObj[Object.keys(categoryObj).filter((k) => !k.startsWith('$'))[0]]
            : undefined)
        // Skip next path part if it's the variant value we just resolved (e.g. path has orientation, horizontal)
        if (propPath[i + 1] === selectedVariant) {
          i++
        }
      } else {
        current = current[pathPart]
      }
    }

    // Check if we found a dimension property
    if (
      current &&
      typeof current === 'object' &&
      '$type' in current &&
      current.$type === 'dimension'
    ) {
      const value = current.$value

      // Check if $value is a plain string token reference (e.g., "{tokens.border-radius.sm}")
      if (typeof value === 'string' && value.trim().startsWith('{')) {
        return classifyDimensionRef(uikitRoot, value)
      }

      // Check if it's an object with value and unit
      if (value && typeof value === 'object' && 'value' in value && 'unit' in value) {
        const dimValue = value.value

        // If value is a string starting with '{', it's a token reference
        if (typeof dimValue === 'string' && dimValue.trim().startsWith('{')) {
          return classifyDimensionRef(uikitRoot, dimValue)
        }

        // If value is a number, it's hardcoded px
        if (typeof dimValue === 'number') {
          return 'px'
        }
      }
    }

    return null
  } catch (error) {
    console.warn('Error checking dimension property type:', error)
    return null
  }
}

/**
 * Gets the dimension category (e.g., 'border-radii', 'general') based on the token value in the UI Kit JSON.
 */
export function getDimensionCategoryFromValue(
  componentName: string,
  propPath: string[],
  selectedVariants: Record<string, string> = {},
  sourceComponent?: string,
): 'border-radii' | 'icons' | 'general' | 'text-size' | null {
  try {
    let componentKey = sourceComponent || componentName.toLowerCase().replace(/\s+/g, '-')
    if (componentKey === 'checkbox-group-item') componentKey = 'checkbox-item'
    if (componentKey === 'radio-button-group-item') componentKey = 'radio-button-item'
    if (componentKey === 'switch-group-item') componentKey = 'switch-item'
    if (componentKey === 'switchitem') componentKey = 'switch-item'
    if (componentKey === 'hover-card-/-popover') componentKey = 'hover-card-popover'
    const uikitRoot: any = uikitJson
    const components = uikitRoot?.['ui-kit']?.components || {}
    const component = components[componentKey]

    if (!component) {
      return null
    }

    // Navigate to the property using the path
    let current: any = component
    let startIndex = 0
    if (propPath[0] === 'components') {
      startIndex = 2
    }
    for (let i = startIndex; i < propPath.length; i++) {
      const pathPart = propPath[i]
      if (current == null || typeof current !== 'object') {
        return null
      }

      if (
        pathPart === 'styles' ||
        pathPart === 'sizes' ||
        pathPart === 'layouts' ||
        pathPart === 'states' ||
        pathPart === 'types' ||
        pathPart === 'orientation' ||
        pathPart === 'content' ||
        pathPart === 'selection-states' ||
        pathPart === 'appearance'
      ) {
        const variantKey =
          pathPart === 'styles'
            ? 'style'
            : pathPart === 'sizes'
              ? 'size'
              : pathPart === 'layouts'
                ? 'layout'
                : pathPart === 'states'
                  ? 'state'
                  : pathPart === 'types'
                    ? 'type'
                    : pathPart === 'orientation'
                      ? 'orientation'
                      : pathPart === 'content'
                        ? 'content'
                        : pathPart
        const selectedVariant =
          selectedVariants[variantKey] || (pathPart === 'orientation' ? 'horizontal' : 'default')
        const categoryObj = current[pathPart]
        // Use the selected variant if it exists, otherwise fall back to the first available variant
        current =
          categoryObj?.[selectedVariant] ??
          (categoryObj
            ? categoryObj[Object.keys(categoryObj).filter((k) => !k.startsWith('$'))[0]]
            : undefined)
        if (propPath[i + 1] === selectedVariant) {
          i++
        }
      } else {
        current = current[pathPart]
      }
    }

    // Check if we found a dimension property
    if (
      current &&
      typeof current === 'object' &&
      '$type' in current &&
      current.$type === 'dimension'
    ) {
      const value = current.$value
      let stringValue = ''

      if (typeof value === 'string') {
        stringValue = value
      } else if (value && typeof value === 'object' && 'value' in value) {
        stringValue = String(value.value)
      }

      if (stringValue.includes('.border-radii.')) return 'border-radii'
      if (stringValue.includes('.icons.')) return 'icons'
      if (stringValue.includes('.general.')) return 'general'
      if (stringValue.includes('.text-size.')) return 'text-size'
    }

    return null
  } catch (error) {
    console.warn('Error checking dimension category:', error)
    return null
  }
}
