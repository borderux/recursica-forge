import { useThemeMode } from '../../../theme/ThemeModeContext'
/**
 * PaddingGroupToolbar Component
 *
 * A reusable toolbar for editing padding properties.
 * Handles both:
 * - Single padding prop (e.g., Accordion)
 * - Separate horizontal-padding and vertical-padding props (e.g., Chip, MenuItem)
 */

import { ComponentProp, parseComponentStructure } from '../../utils/componentToolbarUtils'
import { useVars } from '../../../vars/VarsContext'
import BrandDimensionSliderInline from '../../utils/BrandDimensionSliderInline'
import type { ToolbarPropConfig } from '../../utils/loadToolbarConfig'
import './PaddingGroupToolbar.css'
import type { ComponentLayer } from '../../../../components/registry/types'

interface PaddingGroupToolbarProps {
  componentName: string
  prop: ComponentProp // The parent "padding" prop
  selectedVariants: Record<string, string>
  selectedLayer: ComponentLayer
  groupedPropsConfig?: Record<string, ToolbarPropConfig> // Config for grouped props with visibility
  config?: {
    propNameMapping?: {
      horizontal?: string // default: "horizontal-padding"
      vertical?: string // default: "vertical-padding"
    }
  }
}

export default function PaddingGroupToolbar({
  componentName,
  prop,
  selectedVariants,
  groupedPropsConfig,
  config = {},
}: PaddingGroupToolbarProps) {
  const { propNameMapping = {} } = config

  const horizontalPropName = propNameMapping.horizontal || 'horizontal-padding'
  const verticalPropName = propNameMapping.vertical || 'vertical-padding'

  // Determine if this is a single padding prop or grouped padding props
  const hasGroupedProps = groupedPropsConfig && Object.keys(groupedPropsConfig).length > 0
  const hasHorizontal =
    groupedPropsConfig &&
    ('horizontal-padding' in groupedPropsConfig || 'padding-horizontal' in groupedPropsConfig)
  const hasVertical =
    groupedPropsConfig &&
    ('vertical-padding' in groupedPropsConfig || 'padding-vertical' in groupedPropsConfig)
  const isSinglePadding = !hasGroupedProps || (!hasHorizontal && !hasVertical)

  // Standard prop names handled explicitly — anything else is an "extra" prop
  const standardPropNames = new Set([
    'padding',
    'horizontal-padding',
    'padding-horizontal',
    'vertical-padding',
    'padding-vertical',
    'top-bottom-margin',
  ])

  // Extra grouped props: any in groupedPropsConfig that aren't standard
  const extraPropNames = groupedPropsConfig
    ? Object.keys(groupedPropsConfig).filter((k) => !standardPropNames.has(k) && true)
    : []

  // Find padding-related props from component structure. Parsed during render rather than
  // memoized: the parse also reads the root's theme-mode attribute, which a memo could not see
  // change, so the component subscribes to the mode and re-parses on every render.
  useThemeMode()
  const { uikit } = useVars()
  const structure = parseComponentStructure(componentName, uikit)

  // Single padding prop (e.g., Accordion)
  const singlePaddingProp = (() => {
    if (!isSinglePadding) return undefined
    // Use the prop passed in if it's already the padding prop
    if (prop.name.toLowerCase() === 'padding' && prop.category === 'size') {
      return prop
    }
    // Otherwise find it
    return structure.props.find((p) => {
      if (p.name.toLowerCase() !== 'padding') return false
      if (p.isVariantSpecific && p.variantProp) {
        // Map JSON structure key to toolbar variant key
        const variantKey =
          p.variantProp === 'sizes'
            ? 'size'
            : p.variantProp === 'styles'
              ? 'style'
              : p.variantProp === 'layouts'
                ? 'layout'
                : p.variantProp
        const selectedVariant = selectedVariants[variantKey]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      return true
    })
  })()

  // Horizontal padding prop (for grouped padding)
  const horizontalPaddingProp = (() => {
    if (isSinglePadding) return undefined
    return structure.props.find((p) => {
      const propNameLower = p.name.toLowerCase()
      // Handle variations: "horizontal-padding", "padding-horizontal"
      if (
        propNameLower !== horizontalPropName.toLowerCase() &&
        propNameLower !== 'padding-horizontal' &&
        propNameLower !== 'horizontal-padding'
      ) {
        return false
      }
      if (p.isVariantSpecific && p.variantProp) {
        // Map JSON structure key to toolbar variant key
        const variantKey =
          p.variantProp === 'sizes'
            ? 'size'
            : p.variantProp === 'styles'
              ? 'style'
              : p.variantProp === 'layouts'
                ? 'layout'
                : p.variantProp
        const selectedVariant = selectedVariants[variantKey]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      return true
    })
  })()

  // Vertical padding prop (for grouped padding)
  const verticalPaddingProp = (() => {
    if (isSinglePadding) return undefined
    return structure.props.find((p) => {
      const propNameLower = p.name.toLowerCase()
      // Handle variations: "vertical-padding", "padding-vertical"
      if (
        propNameLower !== verticalPropName.toLowerCase() &&
        propNameLower !== 'padding-vertical' &&
        propNameLower !== 'vertical-padding'
      ) {
        return false
      }
      if (p.isVariantSpecific && p.variantProp) {
        // Map JSON structure key to toolbar variant key
        const variantKey =
          p.variantProp === 'sizes'
            ? 'size'
            : p.variantProp === 'styles'
              ? 'style'
              : p.variantProp === 'layouts'
                ? 'layout'
                : p.variantProp
        const selectedVariant = selectedVariants[variantKey]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      return true
    })
  })()

  // Top-bottom margin props for both layouts (for grouped padding)
  // Find ALL top-bottom-margin props (both stacked and side-by-side)
  const topBottomMarginProps = (() => {
    if (isSinglePadding) return []
    const allMarginProps = structure.props.filter((p) => {
      const propNameLower = p.name.toLowerCase()
      if (propNameLower !== 'top-bottom-margin') {
        return false
      }
      // Only include layout-specific props (they should have variantProp === 'layout')
      if (p.isVariantSpecific && p.variantProp === 'layout') {
        return true
      }
      return false
    })
    return allMarginProps
  })()

  // Get CSS variables
  const singlePaddingVar = singlePaddingProp?.cssVar || ''
  const horizontalPaddingVar = horizontalPaddingProp?.cssVar || ''
  const verticalPaddingVar = verticalPaddingProp?.cssVar || ''

  // Check visibility from toolbar config
  const topBottomMarginVisible = !!groupedPropsConfig?.['top-bottom-margin']

  // Render single padding control
  if (isSinglePadding && singlePaddingVar) {
    return (
      <div className="padding-group-toolbar">
        <div className="padding-group-control">
          <BrandDimensionSliderInline
            targetCssVar={singlePaddingVar}
            label="Padding"
            dimensionCategory="general"
            layer="layer-1"
          />
        </div>
      </div>
    )
  }

  // Render grouped padding controls
  return (
    <div className="padding-group-toolbar">
      {horizontalPaddingVar && (
        <div className="padding-group-control">
          <BrandDimensionSliderInline
            targetCssVar={horizontalPaddingVar}
            label="Horizontal padding"
            dimensionCategory="general"
            layer="layer-1"
          />
        </div>
      )}
      {verticalPaddingVar && (
        <div className="padding-group-control">
          <BrandDimensionSliderInline
            targetCssVar={verticalPaddingVar}
            label="Vertical padding"
            dimensionCategory="general"
            layer="layer-1"
          />
        </div>
      )}
      {topBottomMarginProps.length > 0 &&
        topBottomMarginVisible &&
        topBottomMarginProps.map((marginProp) => {
          // Extract layout variant from path (e.g., "stacked" or "side-by-side")
          const layoutVariant =
            marginProp.path.find((p) => p === 'stacked' || p === 'side-by-side') || 'stacked'
          const layoutLabel = layoutVariant === 'side-by-side' ? 'Side-by-side' : 'Stacked'
          return (
            <div key={marginProp.cssVar} className="padding-group-control">
              <BrandDimensionSliderInline
                targetCssVar={marginProp.cssVar}
                label={`Top and bottom margin (${layoutLabel})`}
                dimensionCategory="general"
                layer="layer-1"
              />
            </div>
          )
        })}
      {extraPropNames.map((propName) => {
        const extraProp = structure.props.find(
          (p) => p.name.toLowerCase() === propName.toLowerCase(),
        )
        if (!extraProp?.cssVar) return null
        const label = groupedPropsConfig?.[propName]?.label || propName
        return (
          <div key={extraProp.cssVar} className="padding-group-control">
            <BrandDimensionSliderInline
              targetCssVar={extraProp.cssVar}
              label={label}
              dimensionCategory="general"
              layer="layer-1"
            />
          </div>
        )
      })}
    </div>
  )
}
