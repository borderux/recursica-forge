import { useState, useEffect } from 'react'
import { readCssVar, readCssVarResolved } from '../../core/css/readCssVar'
import { updateCssVar, removeCssVar } from '../../core/css/updateCssVar'
import { useVars } from '../vars/VarsContext'
import {
  isDtcgToken,
  isJsonObject,
  objectAt,
  type JsonObject,
  type JsonValue,
} from '../../core/types/json'
import { brandRoot } from '../../core/types/brand'
import { useThemeMode } from '../theme/ThemeModeContext'
import { useCssVarsRevision } from '../../components/hooks/useCssVar'
import { tokenFont, parseBrandCssVar } from '../../core/css/cssVarBuilder'
import { toSentenceCase } from '../toolbar/utils/componentToolbarUtils'
import { Slider } from '../../components/adapters/Slider'
import { Label } from '../../components/adapters/Label'

interface DimensionTokenSelectorProps {
  targetCssVar: string
  targetCssVars?: string[]
  label: string
  propName: string // e.g., "border-radius", "font-size", "height"
  minPixelValue?: number // Optional minimum value for pixel slider
  maxPixelValue?: number // Optional maximum value for pixel slider
}

interface DimensionOption {
  label: string
  cssVar: string
}

interface DimensionToken {
  /** The token's CSS variable. */
  name: string
  /** The leading number of its resolved value (16 for "16px"), when it has one. */
  value: number | undefined
  label: string
}

/** The general dimension steps offered for spacing props, in order. */
const GENERAL_STEPS = ['none', 'default', 'sm', 'md', 'lg', 'xl']

const brandDimensionVar = (group: string) => (key: string) =>
  `--recursica_brand_dimensions_${group}_${key}`

/**
 * The tokens in `group` whose CSS variable has been generated, as options. With `keys`, only
 * those keys, in that order.
 */
function groupOptions(
  group: JsonObject | undefined,
  cssVarFor: (key: string) => string,
  keys?: readonly string[],
): DimensionOption[] {
  if (!group) return []
  return (keys ?? Object.keys(group)).flatMap((key) => {
    if (!isDtcgToken(group[key])) return []
    const cssVar = cssVarFor(key)
    return readCssVar(cssVar) ? [{ label: toSentenceCase(key), cssVar }] : []
  })
}

function toTokens(options: DimensionOption[]): DimensionToken[] {
  return options.map((opt) => {
    const match = readCssVarResolved(opt.cssVar)?.match(/^(-?\d+(?:\.\d+)?)/)
    return { name: opt.cssVar, value: match ? parseFloat(match[1]) : undefined, label: opt.label }
  })
}

/** Smallest value first; tokens without a value after, by label. */
function byValue(a: DimensionToken, b: DimensionToken): number {
  if (a.value !== undefined && b.value !== undefined) return a.value - b.value
  if (a.value !== undefined) return -1
  if (b.value !== undefined) return 1
  return a.label.localeCompare(b.label)
}

export default function DimensionTokenSelector({
  targetCssVar,
  targetCssVars = [],
  label,
  propName,
  minPixelValue: minPixelValueProp,
  maxPixelValue: maxPixelValueProp,
}: DimensionTokenSelectorProps) {
  const { theme, tokens: tokensFromVars } = useVars()
  const { mode } = useThemeMode()
  useCssVarsRevision()

  // Helper to extract dimension category from CSS var value
  const getDimensionCategory = (cssVarValue: string): string | null => {
    if (!cssVarValue) return null

    // Check if it's a brand dimension reference using central parser
    const parsed = parseBrandCssVar(cssVarValue)
    if (parsed && parsed.type === 'dimension') {
      return parsed.category
    }

    // Check if it resolves to a brand dimension reference
    const resolved = readCssVarResolved(targetCssVar)
    if (resolved) {
      const resolvedParsed = parseBrandCssVar(resolved)
      if (resolvedParsed && resolvedParsed.type === 'dimension') {
        return resolvedParsed.category
      }
    }

    return null
  }

  // Get available dimension tokens from theme JSON structure and convert to Token format
  const collectDimensionTokens = () => {
    const options: DimensionOption[] = []

    const propNameLower = propName.toLowerCase()

    // Get current dimension category from the CSS var value
    const currentValue = readCssVar(targetCssVar)
    const currentCategory = currentValue ? getDimensionCategory(currentValue) : null

    // For font-size or text-size props, only collect font size tokens from tokens.font.size
    if (propNameLower === 'font-size' || propNameLower === 'text-size') {
      const fontSizes = objectAt(tokensFromVars, 'tokens', 'font', 'size')
      return toTokens(groupOptions(fontSizes, (key) => tokenFont('sizes', key))).sort(byValue)
    }

    // For horizontal-padding, padding, item-gap, divider-item-gap, padding-horizontal, padding-vertical, row-padding, vertical-margin, and icon-text-gap props, only collect general dimensions
    if (
      propNameLower === 'horizontal-padding' ||
      propNameLower === 'padding' ||
      propNameLower === 'item-gap' ||
      propNameLower === 'divider-item-gap' ||
      propNameLower === 'padding-horizontal' ||
      propNameLower === 'padding-vertical' ||
      propNameLower === 'row-padding' ||
      propNameLower === 'vertical-margin' ||
      propNameLower === 'icon-text-gap'
    ) {
      const general = objectAt(brandRoot(theme), 'dimensions', 'general')
      return toTokens(groupOptions(general, brandDimensionVar('general'))).sort(byValue)
    }

    // For icon or icon-size prop, collect icon dimensions AND general dimensions
    if (propNameLower === 'icon' || propNameLower === 'icon-size') {
      const dimensions = objectAt(brandRoot(theme), 'dimensions')
      const icons = objectAt(dimensions, 'icons') ?? objectAt(dimensions, 'icon')
      return toTokens(groupOptions(icons, brandDimensionVar('icons'))).sort(byValue)
    }

    // For track-inner-padding, label-switch-gap, or Label spacing props (bottom-padding, gutter, vertical-padding), only collect general dimensions (none, default, sm, md, lg, xl)
    if (
      propNameLower === 'track-inner-padding' ||
      propNameLower === 'label-switch-gap' ||
      propNameLower === 'bottom-padding' ||
      propNameLower === 'gutter' ||
      propNameLower === 'vertical-padding'
    ) {
      const general = objectAt(brandRoot(theme), 'dimensions', 'general')
      return toTokens(groupOptions(general, brandDimensionVar('general'), GENERAL_STEPS)).sort(
        byValue,
      )
    }

    // For thumb-border-radius or track-border-radius, only collect border-radius dimensions
    if (
      propNameLower === 'thumb-border-radius' ||
      propNameLower === 'track-border-radius' ||
      propNameLower === 'border-radius'
    ) {
      const borderRadius = objectAt(brandRoot(theme), 'dimensions', 'border-radius')
      // "none" first, then by value
      return toTokens(groupOptions(borderRadius, brandDimensionVar('border-radii'))).sort(
        (a, b) => {
          if (a.label.toLowerCase() === 'none') return -1
          if (b.label.toLowerCase() === 'none') return 1
          return byValue(a, b)
        },
      )
    }

    // For other props, collect dimension tokens from theme
    const dimensions = objectAt(brandRoot(theme), 'dimensions') ?? {}

    // Helper to recursively collect dimension options
    const collectDimensions = (obj: JsonValue | undefined, prefix: string[] = []) => {
      if (!isJsonObject(obj)) return

      Object.keys(obj).forEach((key) => {
        if (key.startsWith('$')) return

        const currentPath = [...prefix, key]
        const value = obj[key]

        // If this is a dimension value object
        if (isDtcgToken(value) && '$type' in value) {
          const cssVar = `--recursica_brand_dimensions_${currentPath.join('-')}`
          const cssValue = readCssVar(cssVar)

          // Only add if the CSS var exists (has been generated)
          if (cssValue) {
            options.push({ label: toSentenceCase(key), cssVar })
          }
        } else if (typeof value === 'object') {
          // Continue traversing
          collectDimensions(value, currentPath)
        }
      })
    }

    // First, check if this prop name matches a dimension category (e.g., "border-radius")
    // Skip border-radius, thumb-border-radius, track-border-radius, track-inner-padding, label-switch-gap, icon, thumb-icon-size, height, and Label spacing props since they're handled above or should use general dimensions
    if (
      propNameLower !== 'border-radius' &&
      propNameLower !== 'thumb-border-radius' &&
      propNameLower !== 'track-border-radius' &&
      propNameLower !== 'track-inner-padding' &&
      propNameLower !== 'label-switch-gap' &&
      propNameLower !== 'icon' &&
      propNameLower !== 'thumb-icon-size' &&
      propNameLower !== 'height' &&
      propNameLower !== 'bottom-padding' &&
      propNameLower !== 'gutter' &&
      propNameLower !== 'vertical-padding' &&
      dimensions[propNameLower] &&
      typeof dimensions[propNameLower] === 'object'
    ) {
      collectDimensions(dimensions[propNameLower], [propNameLower])
    }

    // For non-border-radius, non-horizontal-padding, non-padding, non-item-gap, non-divider-item-gap, non-track-inner-padding, non-label-switch-gap, non-icon, non-height, and non-Label spacing props, also collect general dimensions (none, default, sm, md, lg, xl) from the "general" node
    // Note: height and Label spacing props (bottom-padding, gutter, vertical-padding) should use general dimensions, not icon dimensions
    if (
      propNameLower !== 'border-radius' &&
      propNameLower !== 'thumb-border-radius' &&
      propNameLower !== 'track-border-radius' &&
      propNameLower !== 'horizontal-padding' &&
      propNameLower !== 'padding' &&
      propNameLower !== 'item-gap' &&
      propNameLower !== 'divider-item-gap' &&
      propNameLower !== 'track-inner-padding' &&
      propNameLower !== 'label-switch-gap' &&
      propNameLower !== 'icon' &&
      propNameLower !== 'thumb-icon-size'
    ) {
      options.push(
        ...groupOptions(
          objectAt(dimensions, 'general'),
          brandDimensionVar('general'),
          GENERAL_STEPS,
        ),
      )
    }

    // Also collect all nested dimensions (like icon.default, general.sm, etc.)
    // But skip this for border-radius, thumb-border-radius, track-border-radius, horizontal-padding, padding, item-gap, divider-item-gap, track-inner-padding, label-switch-gap, icon, thumb-icon-size, height, and Label spacing props since we only want specific tokens
    if (
      propNameLower !== 'border-radius' &&
      propNameLower !== 'thumb-border-radius' &&
      propNameLower !== 'track-border-radius' &&
      propNameLower !== 'horizontal-padding' &&
      propNameLower !== 'padding' &&
      propNameLower !== 'item-gap' &&
      propNameLower !== 'divider-item-gap' &&
      propNameLower !== 'track-inner-padding' &&
      propNameLower !== 'label-switch-gap' &&
      propNameLower !== 'icon' &&
      propNameLower !== 'thumb-icon-size' &&
      propNameLower !== 'height' &&
      propNameLower !== 'bottom-padding' &&
      propNameLower !== 'gutter' &&
      propNameLower !== 'vertical-padding'
    ) {
      collectDimensions(dimensions, [])
    }

    // Filter out dimensions that don't make sense for this prop
    // Remove dimensions like "gutter.horizontal", "gutter.vertical" which are layout-specific
    // and not relevant for general spacing/sizing props
    const filteredOptions = options.filter((opt) => {
      const cssVarName = opt.cssVar.replace('--recursica_brand_dimensions_', '')
      const cssVarParts = cssVarName.split('-')
      const firstPart = cssVarParts[0]

      // If we have a current category, only show tokens from that category
      if (currentCategory) {
        // Check if this token belongs to the current category
        // e.g., if currentCategory is 'icon', only show 'icon-*' tokens
        // e.g., if currentCategory is 'general', only show 'general-*' tokens
        if (firstPart !== currentCategory) {
          return false
        }
      }

      // For border-radius, thumb-border-radius, or track-border-radius props, only keep border-radius specific tokens
      if (
        propNameLower === 'border-radius' ||
        propNameLower === 'thumb-border-radius' ||
        propNameLower === 'track-border-radius'
      ) {
        // Only keep tokens that start with "border-radius-"
        return firstPart === 'border' && cssVarParts[1] === 'radius'
      }

      // For padding, margin, and gap props, only keep general tokens
      if (
        propNameLower.includes('padding') ||
        propNameLower.includes('margin') ||
        propNameLower.includes('gap')
      ) {
        // Only keep tokens that start with "general-"
        return firstPart === 'general'
      }

      // For icon or thumb-icon-size prop, only keep icon tokens
      if (propNameLower === 'icon' || propNameLower === 'thumb-icon-size') {
        // Only keep tokens that start with "icon-"
        return firstPart === 'icon'
      }

      // Always keep general dimensions (default, sm, md, lg, xl)
      // These are now under dimensions.general, so CSS vars are --recursica_brand_dimensions_general_*
      const generalDims = ['default', 'sm', 'md', 'lg', 'xl']
      // Check if it's a general dimension (either "general-{dim}" or just "{dim}" for backwards compatibility)
      if (firstPart === 'general' && generalDims.includes(cssVarParts[1])) {
        return true
      }
      // Also check for direct general dims (for backwards compatibility if any exist)
      if (generalDims.includes(cssVarName) || generalDims.includes(firstPart)) {
        return true
      }

      // Keep if it matches the prop name category (e.g., "border-radius" for "border-radius" prop)
      if (propNameLower) {
        const propParts = propNameLower.split('-')
        // Check if any part of the CSS var matches any part of the prop name
        if (
          cssVarParts.some(
            (part) => propParts.includes(part) || propParts.some((pp) => part.includes(pp)),
          )
        ) {
          return true
        }
      }

      // Keep common spacing/sizing categories (general.*, icon.*)
      const commonCategories = ['general', 'icon']
      if (commonCategories.includes(firstPart)) {
        return true
      }

      // Filter out layout-specific categories like "gutter" that aren't relevant for component props
      const layoutCategories = ['gutter']
      if (layoutCategories.includes(firstPart)) {
        return false
      }

      // Keep other dimensions by default (border-radius, etc.)
      return true
    })

    // Replace options with filtered list
    options.length = 0
    options.push(...filteredOptions)

    // Remove duplicates
    const uniqueOptions = Array.from(new Map(options.map((opt) => [opt.cssVar, opt])).values())

    // "none" (0px) sorts first by value
    return toTokens(uniqueOptions).sort(byValue)
  }
  const dimensionTokens = collectDimensionTokens()
  const dimensionTokensKey = dimensionTokens
    .map((token) => `${token.name}:${token.value ?? ''}`)
    .join('|')

  // Track slider position in local state - initialized from CSS var once, then controlled by user
  const [selectedToken, setSelectedToken] = useState<string | undefined>(undefined)
  const [pixelValue, setPixelValue] = useState<number>(0)
  const [isPixelMode, setIsPixelMode] = useState<boolean>(false)

  // Helper to check if a value is a theme CSS var reference
  const isThemeVar = (value: string): boolean => {
    return value.trim().startsWith('var(--recursica_')
  }

  // Helper to extract pixel value from CSS value
  const extractPixelValue = (value: string): number => {
    const match = value.match(/^(-?\d+(?:\.\d+)?)px$/i)
    if (match) {
      return parseFloat(match[1])
    }
    return 0
  }

  // Helper to read CSS var and set initial value
  const readInitialValue = () => {
    // Read CSS var value - checks inline styles first, then computed styles (from JSON defaults)
    const currentValue = readCssVar(targetCssVar)
    const propNameLower = propName.toLowerCase()

    if (!currentValue || currentValue === 'null' || currentValue === '') {
      // If no value found, try to read the resolved value (might be a token reference)
      const resolvedValue = readCssVarResolved(targetCssVar)
      if (resolvedValue) {
        // Check if resolved value is a CSS variable reference (not a pixel value)
        if (isThemeVar(resolvedValue)) {
          // It's a CSS variable reference, try to match it to a token
          setIsPixelMode(false)
          const matchingToken = dimensionTokens.find((token) => {
            if (resolvedValue === `var(${token.name})` || resolvedValue === token.name) return true
            const tokenResolved = readCssVarResolved(token.name)
            if (tokenResolved && readCssVarResolved(targetCssVar) === tokenResolved) return true
            return false
          })
          if (matchingToken) {
            setSelectedToken(matchingToken.name)
            return
          }
        }

        // We have a resolved pixel value, try to match it to a token by comparing resolved values
        const pxValue = extractPixelValue(resolvedValue)
        if (pxValue > 0 && dimensionTokens.length > 0) {
          // Try to find a token that resolves to the same pixel value
          const matchingToken = dimensionTokens.find((token) => {
            const tokenResolved = readCssVarResolved(token.name)
            if (tokenResolved) {
              const tokenPxValue = extractPixelValue(tokenResolved)
              // Match if pixel values are very close (within 0.1px tolerance)
              return Math.abs(tokenPxValue - pxValue) < 0.1
            }
            return false
          })

          if (matchingToken) {
            setIsPixelMode(false)
            setSelectedToken(matchingToken.name)
            return
          }
        }

        // No matching token found, use pixel mode
        if (pxValue > 0) {
          setIsPixelMode(true)
          const maxPixelValue = propNameLower === 'max-width' ? 500 : 200
          const minPixelValue = minPixelValueProp ?? 0
          setPixelValue(Math.max(minPixelValue, Math.min(maxPixelValue, pxValue)))
          return
        }
      }

      // For divider-item-gap, padding, item-gap, vertical-padding, horizontal-padding, padding-horizontal, padding-vertical, row-padding, vertical-margin, and icon-text-gap, null means "none"
      // Find the "none" token from recursica_brand.json (general-none)
      if (
        propNameLower === 'divider-item-gap' ||
        propNameLower === 'padding' ||
        propNameLower === 'item-gap' ||
        propNameLower === 'horizontal-padding' ||
        propNameLower === 'padding-horizontal' ||
        propNameLower === 'padding-vertical' ||
        propNameLower === 'row-padding' ||
        propNameLower === 'vertical-margin' ||
        propNameLower === 'icon-text-gap'
      ) {
        // These use general tokens
        const noneToken = dimensionTokens.find((t) => t.name.includes('general-none'))
        setSelectedToken(noneToken?.name)
        setPixelValue(0)
        setIsPixelMode(false)
        return
      } else if (propNameLower === 'vertical-padding') {
        // This uses general tokens
        const noneToken = dimensionTokens.find((t) => t.name.includes('general-none'))
        setSelectedToken(noneToken?.name)
        setPixelValue(0)
        setIsPixelMode(false)
        return
      } else {
        setSelectedToken(undefined)
        // If still no value, default to pixel mode with a reasonable default
        // This ensures the slider is always functional
        const defaultPixelValue = 8 // Default to 8px so slider is movable
        setPixelValue(defaultPixelValue)
        setIsPixelMode(true)
      }
      return
    }

    // Check if it's a theme var or raw pixel value
    if (isThemeVar(currentValue)) {
      // Theme var mode - find matching token
      if (dimensionTokens.length === 0) {
        // No tokens available, fall back to pixel mode
        setIsPixelMode(true)
        const resolvedValue = readCssVarResolved(targetCssVar)
        const pxValue = resolvedValue ? extractPixelValue(resolvedValue) : 8
        const maxPixelValue = propName.toLowerCase() === 'max-width' ? 500 : 200
        const minPixelValue = minPixelValueProp ?? 0
        setPixelValue(Math.max(minPixelValue, Math.min(maxPixelValue, pxValue || 8)))
        setSelectedToken(undefined)
        return
      }

      setIsPixelMode(false)

      // Resolve the current value to see what it actually points to
      const resolvedValue = readCssVarResolved(targetCssVar)

      const matchingToken = dimensionTokens.find((token) => {
        // Exact match with var() wrapper
        if (currentValue === `var(${token.name})` || currentValue === token.name) return true

        // Check resolved value matches token name
        if (
          resolvedValue &&
          (resolvedValue === `var(${token.name})` || resolvedValue === token.name)
        )
          return true

        // Check if current value contains the CSS var reference
        const varName = token.name
          .replace('--recursica_brand_dimensions_', '')
          .replace(tokenFont('sizes', ''), '')
        if (currentValue.includes(varName) || currentValue.includes(token.name)) return true

        // Check if resolved value contains the token name
        if (
          resolvedValue &&
          (resolvedValue.includes(varName) || resolvedValue.includes(token.name))
        )
          return true

        // Try to match by resolving the token and comparing resolved values
        const tokenResolved = readCssVarResolved(token.name)
        if (resolvedValue && tokenResolved && resolvedValue === tokenResolved) return true

        return false
      })

      if (matchingToken) {
        setSelectedToken(matchingToken.name)
      } else {
        // Token not found, fall back to pixel mode with resolved value
        setIsPixelMode(true)
        const pxValue = resolvedValue ? extractPixelValue(resolvedValue) : 8
        const maxPixelValue = propName.toLowerCase() === 'max-width' ? 500 : 200
        const minPixelValue = minPixelValueProp ?? 0
        setPixelValue(Math.max(minPixelValue, Math.min(maxPixelValue, pxValue || 8)))
        setSelectedToken(undefined)
      }
    } else {
      // Raw pixel mode
      setIsPixelMode(true)
      const pxValue = extractPixelValue(currentValue)
      // Determine max pixel value based on prop name
      const maxPixelValue = propName.toLowerCase() === 'max-width' ? 500 : 200
      const minPixelValue = minPixelValueProp ?? 0
      setPixelValue(Math.max(minPixelValue, Math.min(maxPixelValue, pxValue || 8))) // Clamp to minPixelValue-maxPixelValue, default to 8 if 0
    }
  }

  // Read initial value on mount, on theme mode switch, and whenever the inputs it reads from change
  const [readFor, setReadFor] = useState<{
    targetCssVar: string
    dimensionTokensKey: string
    propName: string
    minPixelValueProp: typeof minPixelValueProp
    mode: typeof mode
  } | null>(null)
  if (
    readFor === null ||
    readFor.targetCssVar !== targetCssVar ||
    readFor.dimensionTokensKey !== dimensionTokensKey ||
    readFor.propName !== propName ||
    readFor.minPixelValueProp !== minPixelValueProp ||
    readFor.mode !== mode
  ) {
    setReadFor({ targetCssVar, dimensionTokensKey, propName, minPixelValueProp, mode })
    readInitialValue()
  }

  // Re-read the initial value after a reset (computed styles then come from JSON)
  useEffect(() => {
    const handleReset = () => setReadFor(null)

    window.addEventListener('cssVarsReset', handleReset)
    return () => window.removeEventListener('cssVarsReset', handleReset)
  }, [])

  // One-way binding: slider changes → update local state AND CSS var
  const handleTokenChange = (tokenName: string) => {
    setSelectedToken(tokenName)

    const cssVars = targetCssVars.length > 0 ? targetCssVars : [targetCssVar]

    // Find the token (including "none" from recursica_brand.json)
    const token = dimensionTokens.find((t) => t.name === tokenName)
    if (token) {
      // Check if this is the "none" token (value 0px)
      if (token.value === 0 || token.name.includes('-none')) {
        // Remove CSS var for "none" to use CSS fallback
        cssVars.forEach((cssVar) => {
          removeCssVar(cssVar)
        })
      } else {
        // Set CSS var to token reference
        cssVars.forEach((cssVar) => {
          updateCssVar(cssVar, `var(${token.name})`)
        })
      }
    }

    window.dispatchEvent(
      new CustomEvent('cssVarsUpdated', {
        detail: { cssVars },
      }),
    )
  }

  // Handle pixel slider drag (local state + real-time CSS preview)
  const handlePixelDrag = (value: number) => {
    setPixelValue(value)

    // Apply CSS immediately for real-time preview (no event dispatch)
    const cssVars = targetCssVars.length > 0 ? targetCssVars : [targetCssVar]
    cssVars.forEach((cssVar) => {
      document.documentElement.style.setProperty(cssVar, `${value}px`)
    })
  }

  // Handle pixel slider commit (persist to CSS vars on release)
  const handlePixelCommit = (value: number) => {
    setPixelValue(value)

    const cssVars = targetCssVars.length > 0 ? targetCssVars : [targetCssVar]
    cssVars.forEach((cssVar) => {
      updateCssVar(cssVar, `${value}px`)
    })
    window.dispatchEvent(
      new CustomEvent('cssVarsUpdated', {
        detail: { cssVars },
      }),
    )
  }

  // Determine max pixel value based on prop name or provided prop
  // max-width, label-width can go up to 500px, others default to 200px
  const maxPixelValue =
    maxPixelValueProp ??
    (propName.toLowerCase() === 'max-width' || propName.toLowerCase() === 'label-width' ? 500 : 200)
  const minPixelValue = minPixelValueProp ?? 0

  const sortedTokens = [...dimensionTokens].sort((a, b) => {
    if (a.value !== undefined && b.value !== undefined) {
      return a.value - b.value
    }
    if (a.value !== undefined) return -1
    if (b.value !== undefined) return 1
    return 0
  })

  const foundIdx =
    sortedTokens.length > 0 ? sortedTokens.findIndex((t) => t.name === selectedToken) : -1
  const currentIdx = foundIdx >= 0 ? foundIdx : 0

  const getValueLabel = (value: number) => {
    if (sortedTokens.length === 0) return '—'
    const roundedValue = Math.round(value)
    const token = sortedTokens[roundedValue]

    return token?.label || token?.name.split('-').pop() || token?.name || String(value)
  }
  const minToken = sortedTokens[0]
  const maxToken = sortedTokens.length > 0 ? sortedTokens[sortedTokens.length - 1] : undefined

  // Render pixel slider for raw pixel values
  if (isPixelMode) {
    return (
      <Slider
        value={pixelValue}
        onChange={(val) => handlePixelDrag(typeof val === 'number' ? val : val[0])}
        onChangeCommitted={(val) => handlePixelCommit(typeof val === 'number' ? val : val[0])}
        min={minPixelValue}
        max={maxPixelValue}
        type="discrete"
        step={1}
        layer="layer-3"
        layout="stacked"
        showInput={false}
        showValueLabel={true}
        valueLabel={(val) => `${Math.round(val)}px`}
        minLabel={`${minPixelValue}px`}
        maxLabel={`${maxPixelValue}px`}
        showMinMaxLabels={false}
        label={
          <Label layer="layer-3" layout="stacked">
            {label}
          </Label>
        }
      />
    )
  }

  // Render token slider for theme vars
  // If no tokens available, fall back to pixel mode
  if (dimensionTokens.length === 0) {
    // No tokens, use pixel mode
    const resolvedValue = readCssVarResolved(targetCssVar)
    const pxValue = resolvedValue ? extractPixelValue(resolvedValue) : pixelValue || 8
    const currentMaxPixelValue = propName.toLowerCase() === 'max-width' ? 500 : 200
    const currentMinPixelValue = minPixelValueProp ?? 0
    const currentPixelValue = Math.max(
      currentMinPixelValue,
      Math.min(currentMaxPixelValue, pxValue || 8),
    )

    return (
      <Slider
        value={currentPixelValue}
        onChange={(val) => handlePixelDrag(typeof val === 'number' ? val : val[0])}
        onChangeCommitted={(val) => handlePixelCommit(typeof val === 'number' ? val : val[0])}
        min={currentMinPixelValue}
        max={currentMaxPixelValue}
        type="discrete"
        step={1}
        layer="layer-3"
        layout="stacked"
        showInput={false}
        showValueLabel={true}
        valueLabel={(val) => `${Math.round(val)}px`}
        minLabel={`${currentMinPixelValue}px`}
        maxLabel={`${currentMaxPixelValue}px`}
        showMinMaxLabels={false}
        label={
          <Label layer="layer-3" layout="stacked">
            {label}
          </Label>
        }
      />
    )
  }

  // Don't render if no tokens available
  if (sortedTokens.length === 0) {
    return null
  }

  return (
    <Slider
      value={currentIdx}
      onChange={(val) => {
        const idx = typeof val === 'number' ? val : val[0]
        const token = sortedTokens[Math.round(idx)]
        if (token) {
          handleTokenChange(token.name)
        }
      }}
      min={0}
      max={Math.max(0, sortedTokens.length - 1)}
      type="discrete"
      step={1}
      layer="layer-3"
      layout="stacked"
      showInput={false}
      showValueLabel={true}
      valueLabel={getValueLabel}
      minLabel={minToken?.label || 'None'}
      maxLabel={maxToken?.label || 'Xl'}
      showMinMaxLabels={false}
      label={
        <Label layer="layer-3" layout="stacked">
          {label}
        </Label>
      }
    />
  )
}
