/**
 * TextStyleToolbar Component
 *
 * A reusable toolbar for editing text properties (font-family, font-size, font-weight,
 * letter-spacing, line-height, text-decoration, text-transform) for component text elements.
 */

import { useMemo, useState, useEffect, useCallback } from 'react'
import { readCssVar, readCssVarResolved } from '../../../../core/css/readCssVar'
import { updateCssVar } from '../../../../core/css/updateCssVar'
import { useVars } from '../../../vars/VarsContext'
import { useThemeMode } from '../../../theme/ThemeModeContext'
import { tokenFont, parseTokenCssVar } from '../../../../core/css/cssVarBuilder'
import { toSentenceCase } from '../../utils/componentToolbarUtils'
import {
  getComponentTextCssVar,
  buildComponentCssVarPath,
} from '../../../../components/utils/cssVarNames'
import { Slider } from '../../../../components/adapters/Slider'
import { Label } from '../../../../components/adapters/Label'
import { Tooltip } from '../../../../components/adapters/Tooltip'
import { Button } from '../../../../components/adapters/Button'
import { SegmentedControl } from '../../../../components/adapters/SegmentedControl'
import { iconNameToReactComponent } from '../../../components/iconUtils'
import { Dropdown } from '../../../../components/adapters/Dropdown'
import { getVarsStore } from '../../../../core/store/varsStore'
import { useGlobalRefControl } from '../../../../core/css/globalRefInterceptor'
import './TextStyleToolbar.css'

interface TextStyleToolbarProps {
  componentName: string
  textElementName: string // e.g., "text", "header-text", "content-text"
  selectedVariants: Record<string, string>
  selectedLayer: string
  onClose?: () => void
  allowedProps?: string[]
}

export default function TextStyleToolbar({
  componentName,
  textElementName,
  selectedVariants,
  selectedLayer,
  onClose,
  allowedProps,
}: TextStyleToolbarProps) {
  const { theme, tokens: tokensFromVars, uikit } = useVars()
  const { mode } = useThemeMode()

  // Whether the user expanded the full property list; starts compact on mount (accordion opens)
  const [expandedAllProperties, setExpandedAllProperties] = useState(false)
  // Auto-expand if we have specific allowed properties, otherwise start compact
  const showAllProperties = !!allowedProps || expandedAllProperties

  const isAllowed = useCallback(
    (propName: string) => {
      return !allowedProps || allowedProps.includes(propName)
    },
    [allowedProps],
  )

  // Detect whether this component's text prop lives under size variants by checking the live uikit.
  // Previously this was a hardcoded allowlist ['Avatar']; any component that moves text props into
  // size variants (like Button) now works automatically without code changes here.
  const hasSizeSpecificText = useMemo(() => {
    try {
      const uikitStore = getVarsStore().getState().uikit as any
      const components = uikitStore?.['ui-kit']?.components || uikitStore?.components || {}
      let key = componentName.toLowerCase().replace(/\s+/g, '-')
      if (key === 'hover-card-/-popover') key = 'hover-card-popover'
      const comp = components[key]
      if (!comp) return false
      // Check if textElementName appears inside any size variant's properties
      const sizes = comp?.variants?.sizes || {}
      return Object.values(sizes).some((sv: any) => sv?.properties?.[textElementName] !== undefined)
    } catch {
      return false
    }
  }, [componentName, textElementName])
  const sizeVariant = hasSizeSpecificText
    ? selectedVariants?.size || selectedVariants?.sizeVariant || undefined
    : undefined

  // Components that have state-variant text properties (font-weight, text-decoration, text-transform, font-style)
  // For these components, the 4 state-dependent props are under variants.states.{state}.properties.text.*
  const componentsWithStateSpecificText = ['Link']
  const hasStateSpecificText = componentsWithStateSpecificText.includes(componentName)
  const selectedState = selectedVariants?.states || 'default'

  // Selection-state-variant text (e.g. Tree): ALL text props live under
  // variants.selection-states.{selected|unselected}.properties.text.*. Detected from the
  // live uikit so any such component works without a hardcoded allowlist.
  const hasSelectionStateText = useMemo(() => {
    try {
      const uikitStore = getVarsStore().getState().uikit as any
      const components = uikitStore?.['ui-kit']?.components || uikitStore?.components || {}
      let key = componentName.toLowerCase().replace(/\s+/g, '-')
      if (key === 'hover-card-/-popover') key = 'hover-card-popover'
      const sel = components[key]?.variants?.['selection-states'] || {}
      return Object.values(sel).some((sv: any) => sv?.properties?.[textElementName] !== undefined)
    } catch {
      return false
    }
  }, [componentName, textElementName])
  const selectionStateValue = selectedVariants?.['selection-states']

  // Style × selection-state text (e.g. Tabs item): text lives under
  // variants.styles.{style}.variants.selection-states.{state}.properties.text.* — a
  // selection-state nested inside a style. Detected from the live uikit.
  const hasStyleSelectionStateText = useMemo(() => {
    try {
      const uikitStore = getVarsStore().getState().uikit as any
      const components = uikitStore?.['ui-kit']?.components || uikitStore?.components || {}
      let key = componentName.toLowerCase().replace(/\s+/g, '-')
      if (key === 'hover-card-/-popover') key = 'hover-card-popover'
      const styles = components[key]?.variants?.styles || {}
      return Object.values(styles).some((sv: any) => {
        const sel = sv?.variants?.['selection-states'] || {}
        return Object.values(sel).some((st: any) => st?.properties?.[textElementName] !== undefined)
      })
    } catch {
      return false
    }
  }, [componentName, textElementName])
  const styleValue = selectedVariants?.style

  // Resolve a text sub-property to its CSS var, routing to the style×selection-state path first
  // (Tabs item), then the top-level selection-state path (Tree), then falling back to
  // size-variant / component-level (getComponentTextCssVar).
  const textVar = (sub: string) =>
    hasStyleSelectionStateText && styleValue && selectionStateValue
      ? buildComponentCssVarPath(
          componentName as any,
          'variants',
          'styles',
          styleValue,
          'variants',
          'selection-states',
          selectionStateValue,
          'properties',
          textElementName,
          sub,
        )
      : hasSelectionStateText && selectionStateValue
        ? buildComponentCssVarPath(
            componentName as any,
            'variants',
            'selection-states',
            selectionStateValue,
            'properties',
            textElementName,
            sub,
          )
        : getComponentTextCssVar(componentName as any, textElementName, sub, sizeVariant)

  // Get CSS variables for all text properties
  // Use size variant if available (for components like Avatar where text properties are per size variant)
  const fontFamilyVar = textVar('font-family')
  const fontSizeVar = textVar('font-size')
  const letterSpacingVar = textVar('letter-spacing')
  const lineHeightVar = textVar('line-height')

  // State-dependent text properties: route through state variant path when applicable
  const fontWeightVar = hasStateSpecificText
    ? buildComponentCssVarPath(
        componentName as any,
        'variants',
        'states',
        selectedState,
        'properties',
        textElementName,
        'font-weight',
      )
    : textVar('font-weight')
  const textDecorationVar = hasStateSpecificText
    ? buildComponentCssVarPath(
        componentName as any,
        'variants',
        'states',
        selectedState,
        'properties',
        textElementName,
        'text-decoration',
      )
    : textVar('text-decoration')
  const textTransformVar = hasStateSpecificText
    ? buildComponentCssVarPath(
        componentName as any,
        'variants',
        'states',
        selectedState,
        'properties',
        textElementName,
        'text-transform',
      )
    : textVar('text-transform')
  const fontStyleVar = hasStateSpecificText
    ? buildComponentCssVarPath(
        componentName as any,
        'variants',
        'states',
        selectedState,
        'properties',
        textElementName,
        'font-style',
      )
    : textVar('font-style')

  // Global Ref Control hooks
  const fontFamilyGlobalRef = useGlobalRefControl(fontFamilyVar, uikit)
  const fontSizeGlobalRef = useGlobalRefControl(fontSizeVar, uikit)
  const letterSpacingGlobalRef = useGlobalRefControl(letterSpacingVar, uikit)
  const lineHeightGlobalRef = useGlobalRefControl(lineHeightVar, uikit)
  const fontWeightGlobalRef = useGlobalRefControl(fontWeightVar, uikit)
  const textDecorationGlobalRef = useGlobalRefControl(textDecorationVar, uikit)
  const textTransformGlobalRef = useGlobalRefControl(textTransformVar, uikit)
  const fontStyleGlobalRef = useGlobalRefControl(fontStyleVar, uikit)

  // Get available font families from brand.fonts (primary / secondary / tertiary aliases)
  const fontFamilies = useMemo(() => {
    const options: Array<{ label: string; cssVar: string; value: string }> = []

    try {
      const brandRoot: any = (theme as any)?.brand || theme || {}
      const brandFonts = brandRoot?.fonts || {}
      const tokensRoot: any = (tokensFromVars as any)?.tokens || tokensFromVars || {}
      const typefaces: any = tokensRoot?.font?.typefaces || {}

      Object.keys(brandFonts).forEach((key) => {
        if (key.startsWith('$')) return

        const brandEntry = brandFonts[key]
        const aliasValue = brandEntry?.$value || brandEntry
        if (!aliasValue || typeof aliasValue !== 'string') return

        // Resolve the alias {tokens.font.typefaces.slug} → actual font name
        const slugMatch = String(aliasValue).match(/\{tokens\.font\.typefaces\.([^}]+)\}/)
        if (!slugMatch) return
        const slug = slugMatch[1]
        const typefaceEntry = typefaces[slug]
        const raw = typefaceEntry?.$value

        let fontName = ''
        if (Array.isArray(raw) && raw.length > 0) {
          fontName = typeof raw[0] === 'string' ? raw[0].trim().replace(/^['"]+|['"]+$/g, '') : ''
        } else if (typeof raw === 'string') {
          fontName = raw
            .split(',')[0]
            .trim()
            .replace(/^['"]+|['"]+$/g, '')
        }

        if (!fontName) return

        const cssVar = `--recursica_brand_fonts_${key}`
        const sequenceLabel = toSentenceCase(key)
        const label = `${sequenceLabel} (${fontName})`

        options.push({ label, cssVar, value: `var(${cssVar})` })
      })
    } catch (error) {
      console.error('Error loading font families:', error)
    }

    return options
  }, [theme, tokensFromVars])

  // Get current font family state - declared early so it can be used in useMemo dependencies
  const [currentFontFamily, setCurrentFontFamily] = useState<string>('')

  // Helper function to get available weight keys for the current font
  const getAvailableWeightKeysForFont = useCallback((fontName: string): Set<string> | null => {
    if (!fontName || !fontName.trim()) return null

    try {
      const cleanFontName = fontName
        .trim()
        .replace(/^["']|["']$/g, '')
        .toLowerCase()
      const store = getVarsStore()
      const state = store.getState()
      const tokens = state.tokens as any
      const fontRoot = tokens?.tokens?.font || tokens?.font || {}

      // Check fontVariants structure first (newer structure)
      const fontVariants = fontRoot.fontVariants || {}
      const variants = fontVariants[cleanFontName]

      if (variants && Array.isArray(variants) && variants.length > 0) {
        const weightKeys = new Set<string>()
        variants.forEach((variant: any) => {
          if (variant && typeof variant === 'object' && typeof variant.weight === 'string') {
            // Extract weight key from token reference like {tokens.font.weights.regular}
            const weightMatch = variant.weight.match(/\{tokens?\.font\.weights?\.([a-z0-9\-_]+)\}/i)
            if (weightMatch && weightMatch[1]) {
              weightKeys.add(weightMatch[1])
            }
          }
        })
        return weightKeys.size > 0 ? weightKeys : null
      }

      // Fallback: check $extensions.variants in typefaces (older structure)
      const typefaces = fontRoot?.typefaces || fontRoot?.typeface || {}
      for (const [key, typefaceDef] of Object.entries(typefaces)) {
        if (key.startsWith('$')) continue

        const typeface = typefaceDef as any
        const value = typeface?.$value
        let typefaceFontName = ''

        // Extract font name from value
        if (Array.isArray(value) && value.length > 0) {
          typefaceFontName =
            typeof value[0] === 'string'
              ? value[0]
                  .trim()
                  .replace(/^["']|["']$/g, '')
                  .toLowerCase()
              : ''
        } else if (typeof value === 'string') {
          typefaceFontName = value
            .trim()
            .replace(/^["']|["']$/g, '')
            .toLowerCase()
        }

        // Check if this typeface matches our font
        if (typefaceFontName === cleanFontName) {
          const extensions = typeface?.$extensions
          const googleFontsExt = extensions?.['com.google.fonts']
          const variants = googleFontsExt?.variants || extensions?.variants

          if (variants && Array.isArray(variants) && variants.length > 0) {
            const weightKeys = new Set<string>()
            variants.forEach((variant: any) => {
              if (variant && typeof variant === 'object' && typeof variant.weight === 'string') {
                // Extract weight key from token reference like {tokens.font.weights.regular}
                const weightMatch = variant.weight.match(
                  /\{tokens?\.font\.weights?\.([a-z0-9\-_]+)\}/i,
                )
                if (weightMatch && weightMatch[1]) {
                  weightKeys.add(weightMatch[1])
                }
              }
            })
            return weightKeys.size > 0 ? weightKeys : null
          }
        }
      }
    } catch (error) {
      console.error('Error getting available weights for font:', error)
    }

    return null
  }, [])

  // Helper function to get available style keys for the current font
  const getAvailableStyleKeysForFont = useCallback((fontName: string): Set<string> | null => {
    if (!fontName || !fontName.trim()) return null

    try {
      const cleanFontName = fontName
        .trim()
        .replace(/^["']|["']$/g, '')
        .toLowerCase()
      const store = getVarsStore()
      const state = store.getState()
      const tokens = state.tokens as any
      const fontRoot = tokens?.tokens?.font || tokens?.font || {}

      // Check fontVariants structure first (newer structure)
      const fontVariants = fontRoot.fontVariants || {}
      const variants = fontVariants[cleanFontName]

      if (variants && Array.isArray(variants) && variants.length > 0) {
        const styleKeys = new Set<string>()
        variants.forEach((variant: any) => {
          if (variant && typeof variant === 'object' && typeof variant.style === 'string') {
            // Extract style key from token reference like {tokens.font.styles.normal} or {tokens.font.styles.italic}
            const styleMatch = variant.style.match(/\{tokens?\.font\.styles?\.([a-z0-9\-_]+)\}/i)
            if (styleMatch && styleMatch[1]) {
              styleKeys.add(styleMatch[1])
            }
          }
        })
        return styleKeys.size > 0 ? styleKeys : null
      }

      // Fallback: check $extensions.variants in typefaces (older structure)
      const typefaces = fontRoot?.typefaces || fontRoot?.typeface || {}
      for (const [key, typefaceDef] of Object.entries(typefaces)) {
        if (key.startsWith('$')) continue

        const typeface = typefaceDef as any
        const value = typeface?.$value
        let typefaceFontName = ''

        // Extract font name from value
        if (Array.isArray(value) && value.length > 0) {
          typefaceFontName =
            typeof value[0] === 'string'
              ? value[0]
                  .trim()
                  .replace(/^["']|["']$/g, '')
                  .toLowerCase()
              : ''
        } else if (typeof value === 'string') {
          typefaceFontName = value
            .trim()
            .replace(/^["']|["']$/g, '')
            .toLowerCase()
        }

        // Check if this typeface matches our font
        if (typefaceFontName === cleanFontName) {
          const extensions = typeface?.$extensions
          const googleFontsExt = extensions?.['com.google.fonts']
          const variants = googleFontsExt?.variants || extensions?.variants

          if (variants && Array.isArray(variants) && variants.length > 0) {
            const styleKeys = new Set<string>()
            variants.forEach((variant: any) => {
              if (variant && typeof variant === 'object' && typeof variant.style === 'string') {
                // Extract style key from token reference like {tokens.font.styles.normal} or {tokens.font.styles.italic}
                const styleMatch = variant.style.match(
                  /\{tokens?\.font\.styles?\.([a-z0-9\-_]+)\}/i,
                )
                if (styleMatch && styleMatch[1]) {
                  styleKeys.add(styleMatch[1])
                }
              }
            })
            return styleKeys.size > 0 ? styleKeys : null
          }
        }
      }
    } catch (error) {
      console.error('Error getting available styles for font:', error)
    }

    return null
  }, [])

  // Get available font weights - filtered by selected font
  const fontWeights = useMemo(() => {
    const options: Array<{ label: string; cssVar: string; value: number }> = []

    try {
      const tokensRoot: any = (tokensFromVars as any)?.tokens || {}
      const weights = tokensRoot?.font?.weights || tokensRoot?.font?.weight || {}

      // Get available weight keys for the current font
      let availableWeightKeys: Set<string> | null = null
      if (currentFontFamily) {
        // Extract font name from the CSS variable
        const resolvedValue = readCssVarResolved(currentFontFamily)
        if (resolvedValue) {
          const cleanValue = resolvedValue.trim().replace(/^["']|["']$/g, '')
          const fontNameMatch = cleanValue.match(/^([^,]+)/)
          if (fontNameMatch) {
            const fontName = fontNameMatch[1].trim()
            availableWeightKeys = getAvailableWeightKeysForFont(fontName)
          }
        }
      }

      Object.keys(weights).forEach((key) => {
        if (key.startsWith('$')) return

        // Filter by available weights if we have them
        if (availableWeightKeys && !availableWeightKeys.has(key)) {
          return
        }

        const weightValue = weights[key]
        const weightNum =
          typeof weightValue === 'object' && weightValue?.$value
            ? typeof weightValue.$value === 'number'
              ? weightValue.$value
              : Number(weightValue.$value)
            : typeof weightValue === 'number'
              ? weightValue
              : Number(weightValue)

        if (Number.isFinite(weightNum)) {
          const cssVar = tokenFont('weights', key)
          const cssValue = readCssVar(cssVar)

          if (cssValue) {
            options.push({
              label: toSentenceCase(key),
              cssVar,
              value: weightNum,
            })
          }
        }
      })
    } catch (error) {
      console.error('Error loading font weights:', error)
    }

    // Sort by numeric value
    return options.sort((a, b) => a.value - b.value)
  }, [tokensFromVars, currentFontFamily, getAvailableWeightKeysForFont])

  // Get available letter spacing tokens
  const letterSpacings = useMemo(() => {
    const options: Array<{ label: string; cssVar: string; value: number }> = []
    const foundKeys = new Set<string>()

    try {
      const tokensRoot: any = (tokensFromVars as any)?.tokens || {}
      const spacings =
        tokensRoot?.font?.['letter-spacings'] || tokensRoot?.font?.['letter-spacing'] || {}

      Object.keys(spacings).forEach((key) => {
        if (key.startsWith('$')) return

        const spacingValue = spacings[key]
        const rawSpacingVal = spacingValue?.$value
        const spacingNum = (() => {
          if (rawSpacingVal !== undefined && rawSpacingVal !== null) {
            if (
              typeof rawSpacingVal === 'object' &&
              Object.prototype.hasOwnProperty.call(rawSpacingVal, 'value')
            ) {
              return typeof rawSpacingVal.value === 'number'
                ? rawSpacingVal.value
                : Number(rawSpacingVal.value)
            }
            return typeof rawSpacingVal === 'number' ? rawSpacingVal : Number(rawSpacingVal)
          }
          return typeof spacingValue === 'number' ? spacingValue : Number(spacingValue)
        })()

        // Include all valid tokens, including 0 (default)
        // Check for NaN explicitly since Number.isFinite(0) is true but we want to ensure it's a valid number
        if (Number.isFinite(spacingNum) && !isNaN(spacingNum)) {
          const cssVar = tokenFont('letter-spacings', key)
          // Include all valid tokens, even if CSS variable doesn't exist yet
          // The CSS variable will be created when the token is used
          options.push({
            label: toSentenceCase(key),
            cssVar,
            value: spacingNum,
          })
          foundKeys.add(key)
        }
      })

      // Ensure "default" token is always included (it has value 0)
      if (!foundKeys.has('default')) {
        options.push({
          label: 'Default',
          cssVar: tokenFont('letter-spacings', 'default'),
          value: 0,
        })
      }
    } catch (error) {
      console.error('Error loading letter spacings:', error)
      // Even on error, ensure default is available
      if (!options.find((opt) => opt.cssVar === tokenFont('letter-spacings', 'default'))) {
        options.push({
          label: 'Default',
          cssVar: tokenFont('letter-spacings', 'default'),
          value: 0,
        })
      }
    }

    // Sort by numeric value
    return options.sort((a, b) => a.value - b.value)
  }, [tokensFromVars])

  // Get available line height tokens
  const lineHeights = useMemo(() => {
    const options: Array<{ label: string; cssVar: string; value: number }> = []

    try {
      const tokensRoot: any = (tokensFromVars as any)?.tokens || {}
      const heights = tokensRoot?.font?.['line-heights'] || tokensRoot?.font?.['line-height'] || {}

      Object.keys(heights).forEach((key) => {
        if (key.startsWith('$')) return

        const heightValue = heights[key]
        const rawHeightVal = heightValue?.$value
        const heightNum = (() => {
          if (rawHeightVal !== undefined && rawHeightVal !== null) {
            if (
              typeof rawHeightVal === 'object' &&
              Object.prototype.hasOwnProperty.call(rawHeightVal, 'value')
            ) {
              return typeof rawHeightVal.value === 'number'
                ? rawHeightVal.value
                : Number(rawHeightVal.value)
            }
            return typeof rawHeightVal === 'number' ? rawHeightVal : Number(rawHeightVal)
          }
          return typeof heightValue === 'number' ? heightValue : Number(heightValue)
        })()

        if (Number.isFinite(heightNum)) {
          const cssVar = tokenFont('line-heights', key)
          // Include all valid tokens, even if CSS variable doesn't exist yet
          // The CSS variable will be created when the token is used
          options.push({
            label: toSentenceCase(key),
            cssVar,
            value: heightNum,
          })
        }
      })
    } catch (error) {
      console.error('Error loading line heights:', error)
    }

    // Sort by numeric value
    return options.sort((a, b) => a.value - b.value)
  }, [tokensFromVars])

  // Get available font size tokens
  const fontSizes = useMemo(() => {
    const options: Array<{ label: string; cssVar: string; sizeKey: string; fontSize: number }> = []

    try {
      const tokensRoot: any = (tokensFromVars as any)?.tokens || {}
      const sizes = tokensRoot?.font?.sizes || tokensRoot?.font?.size || {}

      Object.keys(sizes).forEach((sizeKey) => {
        if (sizeKey.startsWith('$')) return

        const sizeValue = sizes[sizeKey]
        if (sizeValue && typeof sizeValue === 'object' && '$value' in sizeValue) {
          const cssVar = tokenFont('sizes', sizeKey)
          const cssValue = readCssVar(cssVar)

          if (cssValue) {
            const resolvedValue = readCssVarResolved(cssVar)
            let fontSize = 0

            if (resolvedValue) {
              const match = resolvedValue.match(/([\d.]+)(px|rem|em)/)
              if (match) {
                const value = parseFloat(match[1])
                const unit = match[2]

                if (unit === 'px') {
                  fontSize = value
                } else if (unit === 'rem' || unit === 'em') {
                  fontSize = value * 16
                }
              } else {
                const numMatch = resolvedValue.match(/([\d.]+)/)
                if (numMatch) {
                  fontSize = parseFloat(numMatch[1])
                }
              }
            }

            // Format label from size key (e.g., "2xs" -> "2Xs", "sm" -> "Sm")
            const formattedLabel =
              sizeKey === '2xs'
                ? '2Xs'
                : sizeKey === '2xl'
                  ? '2Xl'
                  : sizeKey === '3xl'
                    ? '3Xl'
                    : sizeKey === '4xl'
                      ? '4Xl'
                      : sizeKey === '5xl'
                        ? '5Xl'
                        : sizeKey === '6xl'
                          ? '6Xl'
                          : sizeKey.charAt(0).toUpperCase() + sizeKey.slice(1)

            options.push({
              label: formattedLabel,
              cssVar,
              sizeKey,
              fontSize,
            })
          }
        }
      })
    } catch (error) {
      console.error('Error loading font sizes:', error)
    }

    // Sort by font-size from smallest to largest
    return options.sort((a, b) => a.fontSize - b.fontSize)
  }, [tokensFromVars])

  // Text decoration options with Radix UI icons
  const textDecorationOptions = useMemo(() => {
    const NoneIcon = iconNameToReactComponent('radix-text-none')
    const UnderlineIcon = iconNameToReactComponent('radix-underline')
    const StrikethroughIcon = iconNameToReactComponent('radix-strikethrough')
    return [
      { value: 'none', label: 'None', icon: NoneIcon ? <NoneIcon size={16} /> : null },
      {
        value: 'underline',
        label: 'Underline',
        icon: UnderlineIcon ? <UnderlineIcon size={16} /> : null,
      },
      {
        value: 'line-through',
        label: 'Line Through',
        icon: StrikethroughIcon ? <StrikethroughIcon size={16} /> : null,
      },
    ]
  }, [])

  // Text transform options with Radix UI icons
  const textTransformOptions = useMemo(() => {
    const TextNoneIcon = iconNameToReactComponent('radix-text-none')
    const UppercaseIcon = iconNameToReactComponent('radix-letter-case-uppercase')
    const LowercaseIcon = iconNameToReactComponent('radix-letter-case-lowercase')
    const CapitalizeIcon = iconNameToReactComponent('radix-letter-case-capitalize')
    return [
      { value: 'none', label: 'Original', icon: TextNoneIcon ? <TextNoneIcon size={16} /> : null },
      {
        value: 'uppercase',
        label: 'Uppercase',
        icon: UppercaseIcon ? <UppercaseIcon size={16} /> : null,
      },
      {
        value: 'lowercase',
        label: 'Lowercase',
        icon: LowercaseIcon ? <LowercaseIcon size={16} /> : null,
      },
      {
        value: 'titlecase',
        label: 'Capitalize',
        icon: CapitalizeIcon ? <CapitalizeIcon size={16} /> : null,
      },
    ]
  }, [])

  // Font style options with Radix UI icons (for italics) - filtered by selected font
  const fontStyleOptions = useMemo(() => {
    const RomanIcon = iconNameToReactComponent('radix-font-roman')
    const ItalicIcon = iconNameToReactComponent('radix-font-italic')

    const allOptions = [
      { value: 'normal', label: 'Normal', icon: RomanIcon ? <RomanIcon size={16} /> : null },
      { value: 'italic', label: 'Italic', icon: ItalicIcon ? <ItalicIcon size={16} /> : null },
    ]

    // Filter based on available styles for the current font
    if (currentFontFamily) {
      // Extract font name from the CSS variable
      const resolvedValue = readCssVarResolved(currentFontFamily)
      if (resolvedValue) {
        const cleanValue = resolvedValue.trim().replace(/^["']|["']$/g, '')
        const fontNameMatch = cleanValue.match(/^([^,]+)/)
        if (fontNameMatch) {
          const fontName = fontNameMatch[1].trim()
          const availableStyleKeys = getAvailableStyleKeysForFont(fontName)

          // If we have variant restrictions, filter the options
          if (availableStyleKeys && availableStyleKeys.size > 0) {
            // Map style keys to CSS values (normal/italic)
            // Style keys from tokens might be "normal" or "italic"
            const filteredOptions = allOptions.filter((option) => {
              // Check if the style is available
              // Normalize the option value to match token style keys
              const optionStyleKey = option.value.toLowerCase()
              return availableStyleKeys.has(optionStyleKey)
            })

            // Only return filtered options if we have at least one
            // If only "normal" is available, we'll still show it (but the control will be hidden if there's only one option)
            return filteredOptions.length > 0 ? filteredOptions : allOptions
          }
        }
      }
    }

    // Default: return all options if no restrictions found
    return allOptions
  }, [currentFontFamily, getAvailableStyleKeysForFont])

  // Reverse mapping from CSS resolved values to segmented control option values.
  // Tokens store CSS-native values (e.g. "capitalize") but the segmented control
  // options use token names (e.g. "titlecase"). This map converts back.
  const cssToOptionValue: Record<string, string> = useMemo(
    () => ({
      capitalize: 'titlecase',
    }),
    [],
  )

  // Helper to resolve value and ensure it's clean
  const getResolvedValue = useCallback(
    (cssVar: string, fallback: string) => {
      const value = readCssVarResolved(cssVar) || readCssVar(cssVar) || fallback
      // Remove quotes if present (shouldn't be for these properties, but safety first)
      const cleaned = value.replace(/^["']|["']$/g, '').trim()
      return cssToOptionValue[cleaned] || cleaned
    },
    [cssToOptionValue],
  )

  // Get current values - make font family reactive
  const [currentTextDecoration, setCurrentTextDecoration] = useState<string>(() =>
    getResolvedValue(textDecorationVar, 'none'),
  )
  const [currentTextTransform, setCurrentTextTransform] = useState<string>(() =>
    getResolvedValue(textTransformVar, 'none'),
  )
  const [currentFontStyle, setCurrentFontStyle] = useState<string>(() =>
    getResolvedValue(fontStyleVar, 'normal'),
  )

  // Update current font family when CSS variable changes
  useEffect(() => {
    const updateCurrentFontFamily = () => {
      const currentFontFamilyValue = readCssVar(fontFamilyVar) || ''
      // Extract CSS var name from value (e.g., "var(--recursica_tokens_font_typefaces_primary)" -> "--recursica_tokens_font_typefaces_primary")
      const extracted =
        currentFontFamilyValue.match(/var\(([^)]+)\)/)?.[1] || currentFontFamilyValue

      if (fontFamilies.length === 0) {
        setCurrentFontFamily(extracted)
        return
      }

      // First, try exact match by CSS var name
      const exactMatch = fontFamilies.find((f) => f.cssVar === extracted)
      if (exactMatch) {
        setCurrentFontFamily(exactMatch.cssVar)
        return
      }

      // If extracted looks like a CSS var (starts with --), try resolving it
      if (extracted.startsWith('--')) {
        const currentResolved = readCssVarResolved(extracted)
        if (currentResolved) {
          const resolvedMatch = fontFamilies.find((f) => {
            const fResolved = readCssVarResolved(f.cssVar)
            return fResolved && fResolved.trim() === currentResolved.trim()
          })
          if (resolvedMatch) {
            setCurrentFontFamily(resolvedMatch.cssVar)
            return
          }
        }
      } else if (extracted) {
        // Extracted is a resolved font name (e.g., "Lexend") — happens when CSS var
        // is set via scoped CSS rather than inline styles on :root.
        // Compare by normalizing the resolved font name against each family's resolved value.
        const normalizedExtracted = extracted
          .trim()
          .replace(/^["']|["']$/g, '')
          .split(',')[0]
          .trim()
          .toLowerCase()
        const resolvedMatch = fontFamilies.find((f) => {
          const fResolved = readCssVarResolved(f.cssVar)
          if (!fResolved) return false
          const normalizedResolved = fResolved
            .trim()
            .replace(/^["']|["']$/g, '')
            .split(',')[0]
            .trim()
            .toLowerCase()
          return normalizedResolved === normalizedExtracted
        })
        if (resolvedMatch) {
          setCurrentFontFamily(resolvedMatch.cssVar)
          return
        }
      }

      // No match found, keep the extracted value
      setCurrentFontFamily(extracted)
    }

    updateCurrentFontFamily()

    // Listen for CSS var updates
    const handleUpdate = () => {
      updateCurrentFontFamily()
    }

    window.addEventListener('cssVarsUpdated', handleUpdate)
    window.addEventListener('cssVarsReset', handleUpdate)
    return () => {
      window.removeEventListener('cssVarsUpdated', handleUpdate)
      window.removeEventListener('cssVarsReset', handleUpdate)
    }
  }, [fontFamilyVar, fontFamilies])

  // Update current text decoration, transform, and font style when CSS variables change
  useEffect(() => {
    const updateValues = () => {
      const decorationValue = getResolvedValue(textDecorationVar, 'none')
      const transformValue = getResolvedValue(textTransformVar, 'none')
      const styleValue = getResolvedValue(fontStyleVar, 'normal')
      setCurrentTextDecoration(decorationValue)
      setCurrentTextTransform(transformValue)
      setCurrentFontStyle(styleValue)
    }

    updateValues()

    // Listen for CSS var updates
    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      const updatedVars = detail?.cssVars || []
      // Update if any of these vars were updated, or if no specific vars were mentioned (global update)
      if (
        updatedVars.length === 0 ||
        updatedVars.includes(textDecorationVar) ||
        updatedVars.includes(textTransformVar) ||
        updatedVars.includes(fontStyleVar)
      ) {
        updateValues()
      }
    }

    window.addEventListener('cssVarsUpdated', handleUpdate)
    window.addEventListener('cssVarsReset', handleUpdate)

    // Also watch for direct style changes using MutationObserver
    const observer = new MutationObserver(() => {
      updateValues()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    })

    return () => {
      window.removeEventListener('cssVarsUpdated', handleUpdate)
      window.removeEventListener('cssVarsReset', handleUpdate)
      observer.disconnect()
    }
  }, [textDecorationVar, textTransformVar, fontStyleVar])

  // Find current font weight token
  const [currentFontWeightToken, setCurrentFontWeightToken] = useState<string | undefined>(
    undefined,
  )
  const [currentLetterSpacingToken, setCurrentLetterSpacingToken] = useState<string | undefined>(
    undefined,
  )
  const [currentLineHeightToken, setCurrentLineHeightToken] = useState<string | undefined>(
    undefined,
  )
  const [currentFontSizeToken, setCurrentFontSizeToken] = useState<string | undefined>(undefined)

  // Read the current token selections from the CSS vars; a property with no matching token is left out
  const readInitialTokens = useCallback(() => {
    const found: {
      fontSize?: string
      fontWeight?: string
      letterSpacing?: string
      lineHeight?: string
    } = {}
    const fontWeightValue = readCssVarResolved(fontWeightVar) || readCssVar(fontWeightVar) || ''
    const letterSpacingValue =
      readCssVarResolved(letterSpacingVar) || readCssVar(letterSpacingVar) || ''
    const lineHeightValue = readCssVarResolved(lineHeightVar) || readCssVar(lineHeightVar) || ''
    const fontSizeValue = readCssVarResolved(fontSizeVar) || readCssVar(fontSizeVar) || ''

    // Find matching token for font size
    if (fontSizeValue) {
      const sizeParsed = parseTokenCssVar(fontSizeValue)
      if (sizeParsed && sizeParsed.type === 'font') {
        found.fontSize = tokenFont('sizes', sizeParsed.key)
      } else {
        // Try to match by resolved pixel value
        const resolved = readCssVarResolved(fontSizeVar)
        if (resolved) {
          // First try to find a CSS variable reference in the resolved value
          const sizeParsedResolved = parseTokenCssVar(resolved)
          if (sizeParsedResolved && sizeParsedResolved.type === 'font') {
            found.fontSize = tokenFont('sizes', sizeParsedResolved.key)
          } else {
            // Try to match by pixel/rem/em value
            const pixelMatch = resolved.match(/([\d.]+)(px|rem|em)/)
            if (pixelMatch && fontSizes.length > 0) {
              const value = parseFloat(pixelMatch[1])
              const unit = pixelMatch[2]
              const pixelValue =
                unit === 'px' ? value : unit === 'rem' || unit === 'em' ? value * 16 : value

              // Find the closest matching font size by pixel value
              let closestToken = fontSizes[0]
              let closestDiff = Math.abs(closestToken.fontSize - pixelValue)

              for (const token of fontSizes) {
                const diff = Math.abs(token.fontSize - pixelValue)
                if (diff < closestDiff) {
                  closestDiff = diff
                  closestToken = token
                }
              }

              // Only use the match if it's reasonably close (within 2px)
              if (closestDiff <= 2) {
                found.fontSize = closestToken.cssVar
              }
            }
          }
        }
      }
    }

    // Find matching token for font weight
    if (fontWeightValue) {
      const weightParsed = parseTokenCssVar(fontWeightValue)
      if (weightParsed && weightParsed.type === 'font') {
        found.fontWeight = tokenFont('weights', weightParsed.key)
      } else {
        // Try to match by numeric value
        const numMatch = fontWeightValue.match(/(\d+)/)
        if (numMatch) {
          const numValue = parseInt(numMatch[1], 10)
          const matchingToken = fontWeights.find((w) => w.value === numValue)
          if (matchingToken) {
            found.fontWeight = matchingToken.cssVar
          }
        }
      }
    }

    // Find matching token for letter spacing
    if (letterSpacingValue) {
      const spacingParsed = parseTokenCssVar(letterSpacingValue)
      if (spacingParsed && spacingParsed.type === 'font') {
        found.letterSpacing = tokenFont('letter-spacings', spacingParsed.key)
      } else {
        // Try to match by resolved value (letter spacing is typically in em units)
        const resolved = readCssVarResolved(letterSpacingVar)
        if (resolved && letterSpacings.length > 0) {
          // Letter spacing is typically stored as "Xem" or just a number
          // Try to extract numeric value from various formats
          const emMatch = resolved.match(/([\d.+-]+)(em|rem|px)?/)
          if (emMatch) {
            const value = parseFloat(emMatch[1])
            if (!isNaN(value)) {
              const unit = emMatch[2]
              // Letter spacing tokens store values in em, so compare directly
              const emValue =
                unit === 'px'
                  ? value / 16
                  : unit === 'rem' || unit === 'em' || !unit
                    ? value
                    : value

              // Find the closest matching letter spacing by value
              let closestToken = letterSpacings[0]
              let closestDiff = Math.abs(closestToken.value - emValue)

              for (const token of letterSpacings) {
                const diff = Math.abs(token.value - emValue)
                if (diff < closestDiff) {
                  closestDiff = diff
                  closestToken = token
                }
              }

              // Use a percentage-based tolerance: 5% of the value or 0.0001, whichever is larger
              const tolerance = Math.max(Math.abs(emValue) * 0.05, 0.0001)
              if (closestDiff <= tolerance) {
                found.letterSpacing = closestToken.cssVar
              }
            }
          }
        }
      }
    }

    // Find matching token for line height
    if (lineHeightValue) {
      const heightParsed = parseTokenCssVar(lineHeightValue)
      if (heightParsed && heightParsed.type === 'font') {
        found.lineHeight = tokenFont('line-heights', heightParsed.key)
      } else {
        // Try to match by resolved value (line height can be unitless, px, em, or rem)
        const resolved = readCssVarResolved(lineHeightVar)
        if (resolved && lineHeights.length > 0) {
          // Line height can be unitless or have units
          const heightMatch = resolved.match(/([\d.]+)(px|rem|em)?/)
          if (heightMatch) {
            const value = parseFloat(heightMatch[1])
            if (!isNaN(value)) {
              const unit = heightMatch[2]

              // Line height tokens store values as numbers (could be unitless multipliers or pixel values)
              let numericValue = value

              if (unit === 'px') {
                numericValue = value
              } else if (unit === 'rem' || unit === 'em') {
                numericValue = value
              }
              // If no unit, it's already a unitless multiplier

              // Find the closest matching line height by value
              let closestToken = lineHeights[0]
              let closestDiff = Math.abs(closestToken.value - numericValue)

              for (const token of lineHeights) {
                const diff = Math.abs(token.value - numericValue)
                if (diff < closestDiff) {
                  closestDiff = diff
                  closestToken = token
                }
              }

              // Use a percentage-based tolerance: 1% of the value or 0.01, whichever is larger
              const tolerance = Math.max(Math.abs(numericValue) * 0.01, 0.01)
              if (closestDiff <= tolerance) {
                found.lineHeight = closestToken.cssVar
              }
            }
          }
        }
      }
    }
    return found
  }, [
    fontWeightVar,
    letterSpacingVar,
    lineHeightVar,
    fontSizeVar,
    fontWeights,
    fontSizes,
    letterSpacings,
    lineHeights,
  ])

  // Initialize current token selections on mount and whenever the reader's inputs change
  const initialTokens = useMemo(() => readInitialTokens(), [readInitialTokens])
  const [prevInitialTokens, setPrevInitialTokens] = useState<typeof initialTokens | null>(null)
  if (initialTokens !== prevInitialTokens) {
    setPrevInitialTokens(initialTokens)
    if (initialTokens.fontSize !== undefined) setCurrentFontSizeToken(initialTokens.fontSize)
    if (initialTokens.fontWeight !== undefined) setCurrentFontWeightToken(initialTokens.fontWeight)
    if (initialTokens.letterSpacing !== undefined)
      setCurrentLetterSpacingToken(initialTokens.letterSpacing)
    if (initialTokens.lineHeight !== undefined) setCurrentLineHeightToken(initialTokens.lineHeight)
  }

  // Listen for CSS var updates
  useEffect(() => {
    const handleUpdate = () => {
      const fontWeightValue = readCssVarResolved(fontWeightVar) || readCssVar(fontWeightVar) || ''
      const letterSpacingValue =
        readCssVarResolved(letterSpacingVar) || readCssVar(letterSpacingVar) || ''
      const lineHeightValue = readCssVarResolved(lineHeightVar) || readCssVar(lineHeightVar) || ''
      const fontSizeValue = readCssVarResolved(fontSizeVar) || readCssVar(fontSizeVar) || ''

      if (fontSizeValue) {
        const sizeParsed = parseTokenCssVar(fontSizeValue)
        if (sizeParsed && sizeParsed.type === 'font') {
          setCurrentFontSizeToken(tokenFont('sizes', sizeParsed.key))
        } else {
          // Try to match by resolved pixel value
          const resolved = readCssVarResolved(fontSizeVar)
          if (resolved) {
            const sizeParsedResolved = parseTokenCssVar(resolved)
            if (sizeParsedResolved && sizeParsedResolved.type === 'font') {
              setCurrentFontSizeToken(tokenFont('sizes', sizeParsedResolved.key))
            } else if (fontSizes.length > 0) {
              // Try to match by pixel/rem/em value
              const pixelMatch = resolved.match(/([\d.]+)(px|rem|em)/)
              if (pixelMatch) {
                const value = parseFloat(pixelMatch[1])
                const unit = pixelMatch[2]
                const pixelValue =
                  unit === 'px' ? value : unit === 'rem' || unit === 'em' ? value * 16 : value

                // Find the closest matching font size by pixel value
                let closestToken = fontSizes[0]
                let closestDiff = Math.abs(closestToken.fontSize - pixelValue)

                for (const token of fontSizes) {
                  const diff = Math.abs(token.fontSize - pixelValue)
                  if (diff < closestDiff) {
                    closestDiff = diff
                    closestToken = token
                  }
                }

                // Only use the match if it's reasonably close (within 2px)
                if (closestDiff <= 2) {
                  setCurrentFontSizeToken(closestToken.cssVar)
                }
              }
            }
          }
        }
      }

      if (fontWeightValue) {
        const weightParsed = parseTokenCssVar(fontWeightValue)
        if (weightParsed && weightParsed.type === 'font') {
          setCurrentFontWeightToken(tokenFont('weights', weightParsed.key))
        }
      }

      if (letterSpacingValue) {
        const spacingParsed = parseTokenCssVar(letterSpacingValue)
        if (spacingParsed && spacingParsed.type === 'font') {
          setCurrentLetterSpacingToken(tokenFont('letter-spacings', spacingParsed.key))
        } else if (letterSpacings.length > 0) {
          // Try to match by resolved value (letter spacing is typically in em units)
          const resolved = readCssVarResolved(letterSpacingVar)
          if (resolved) {
            const emMatch = resolved.match(/([\d.+-]+)(em|rem|px)?/)
            if (emMatch) {
              const value = parseFloat(emMatch[1])
              if (!isNaN(value)) {
                const unit = emMatch[2]
                // Letter spacing tokens store values in em, so compare directly
                const emValue =
                  unit === 'px'
                    ? value / 16
                    : unit === 'rem' || unit === 'em' || !unit
                      ? value
                      : value

                // Find the closest matching letter spacing by value
                let closestToken = letterSpacings[0]
                let closestDiff = Math.abs(closestToken.value - emValue)

                for (const token of letterSpacings) {
                  const diff = Math.abs(token.value - emValue)
                  if (diff < closestDiff) {
                    closestDiff = diff
                    closestToken = token
                  }
                }

                // Use a percentage-based tolerance: 5% of the value or 0.0001, whichever is larger
                const tolerance = Math.max(Math.abs(emValue) * 0.05, 0.0001)
                if (closestDiff <= tolerance) {
                  setCurrentLetterSpacingToken(closestToken.cssVar)
                }
              }
            }
          }
        }
      }

      if (lineHeightValue) {
        const heightParsed = parseTokenCssVar(lineHeightValue)
        if (heightParsed && heightParsed.type === 'font') {
          setCurrentLineHeightToken(tokenFont('line-heights', heightParsed.key))
        } else if (lineHeights.length > 0) {
          // Try to match by resolved value (line height can be unitless, px, em, or rem)
          const resolved = readCssVarResolved(lineHeightVar)
          if (resolved) {
            const heightMatch = resolved.match(/([\d.]+)(px|rem|em)?/)
            if (heightMatch) {
              const value = parseFloat(heightMatch[1])
              if (!isNaN(value)) {
                const unit = heightMatch[2]

                // Line height tokens store values as numbers (could be unitless multipliers or pixel values)
                let numericValue = value

                if (unit === 'px') {
                  numericValue = value
                } else if (unit === 'rem' || unit === 'em') {
                  numericValue = value
                }
                // If no unit, it's already a unitless multiplier

                // Find the closest matching line height by value
                let closestToken = lineHeights[0]
                let closestDiff = Math.abs(closestToken.value - numericValue)

                for (const token of lineHeights) {
                  const diff = Math.abs(token.value - numericValue)
                  if (diff < closestDiff) {
                    closestDiff = diff
                    closestToken = token
                  }
                }

                // Use a percentage-based tolerance: 1% of the value or 0.01, whichever is larger
                const tolerance = Math.max(Math.abs(numericValue) * 0.01, 0.01)
                if (closestDiff <= tolerance) {
                  setCurrentLineHeightToken(closestToken.cssVar)
                }
              }
            }
          }
        }
      }
    }

    window.addEventListener('cssVarsUpdated', handleUpdate)
    window.addEventListener('cssVarsReset', handleUpdate)
    return () => {
      window.removeEventListener('cssVarsUpdated', handleUpdate)
      window.removeEventListener('cssVarsReset', handleUpdate)
    }
  }, [
    fontWeightVar,
    letterSpacingVar,
    lineHeightVar,
    fontSizeVar,
    fontSizes,
    letterSpacings,
    lineHeights,
  ])

  // Handlers
  const handleFontFamilyChange = useCallback(
    (cssVar: string) => {
      const tokenValue = `var(${cssVar})`
      updateCssVar(fontFamilyVar, tokenValue)
      // Update state immediately for UI responsiveness
      setCurrentFontFamily(cssVar)

      // Check if current font weight is available for the new font
      // Extract font name from the new CSS variable
      const resolvedValue = readCssVarResolved(cssVar)
      if (resolvedValue && currentFontWeightToken) {
        const cleanValue = resolvedValue.trim().replace(/^["']|["']$/g, '')
        const fontNameMatch = cleanValue.match(/^([^,]+)/)
        if (fontNameMatch) {
          const fontName = fontNameMatch[1].trim()
          const availableWeightKeys = getAvailableWeightKeysForFont(fontName)

          if (availableWeightKeys && availableWeightKeys.size > 0) {
            // Extract current weight key from CSS var (e.g., "--recursica_tokens_font_weights_regular" -> "regular")
            const weightParsed = parseTokenCssVar(currentFontWeightToken)
            const currentWeightKey =
              weightParsed && weightParsed.type === 'font' ? weightParsed.key : null

            // If current weight is not available, switch to first available weight
            if (currentWeightKey && !availableWeightKeys.has(currentWeightKey)) {
              // Find the first available weight token
              const tokensRoot: any = (tokensFromVars as any)?.tokens || {}
              const weights = tokensRoot?.font?.weights || tokensRoot?.font?.weight || {}

              // Get all available weights sorted by value
              const availableWeights: Array<{ key: string; cssVar: string; value: number }> = []
              Object.keys(weights).forEach((key) => {
                if (key.startsWith('$')) return
                if (!availableWeightKeys.has(key)) return

                const weightValue = weights[key]
                const weightNum =
                  typeof weightValue === 'object' && weightValue?.$value
                    ? typeof weightValue.$value === 'number'
                      ? weightValue.$value
                      : Number(weightValue.$value)
                    : typeof weightValue === 'number'
                      ? weightValue
                      : Number(weightValue)

                if (Number.isFinite(weightNum)) {
                  const cssVar = tokenFont('weights', key)
                  const cssValue = readCssVar(cssVar)
                  if (cssValue) {
                    availableWeights.push({ key, cssVar, value: weightNum })
                  }
                }
              })

              // Sort by value and use the first one (or closest to current if possible)
              availableWeights.sort((a, b) => a.value - b.value)

              if (availableWeights.length > 0) {
                // Try to find closest weight to current, otherwise use first
                let targetWeight = availableWeights[0]
                if (currentWeightKey) {
                  const currentWeightValue = weights[currentWeightKey]
                  const currentWeightNum =
                    typeof currentWeightValue === 'object' && currentWeightValue?.$value
                      ? typeof currentWeightValue.$value === 'number'
                        ? currentWeightValue.$value
                        : Number(currentWeightValue.$value)
                      : typeof currentWeightValue === 'number'
                        ? currentWeightValue
                        : Number(currentWeightValue)

                  if (Number.isFinite(currentWeightNum)) {
                    // Find closest available weight
                    let closest = availableWeights[0]
                    let closestDiff = Math.abs(closest.value - currentWeightNum)
                    for (const weight of availableWeights) {
                      const diff = Math.abs(weight.value - currentWeightNum)
                      if (diff < closestDiff) {
                        closestDiff = diff
                        closest = weight
                      }
                    }
                    targetWeight = closest
                  }
                }

                // Update to the target weight directly (inline the handler logic to avoid dependency)
                setCurrentFontWeightToken(targetWeight.cssVar)
                const tokenValue = `var(${targetWeight.cssVar})`
                updateCssVar(fontWeightVar, tokenValue)
                requestAnimationFrame(() => {
                  window.dispatchEvent(
                    new CustomEvent('cssVarsUpdated', {
                      detail: { cssVars: [fontWeightVar] },
                    }),
                  )
                })
              }
            }
          }
        }
      }

      // Check if current font style is available for the new font
      if (resolvedValue && currentFontStyle) {
        const cleanValue = resolvedValue.trim().replace(/^["']|["']$/g, '')
        const fontNameMatch = cleanValue.match(/^([^,]+)/)
        if (fontNameMatch) {
          const fontName = fontNameMatch[1].trim()
          const availableStyleKeys = getAvailableStyleKeysForFont(fontName)

          // If we have variant restrictions and current style is not available, switch to normal
          if (availableStyleKeys && availableStyleKeys.size > 0) {
            const currentStyleKey = currentFontStyle.toLowerCase()
            if (!availableStyleKeys.has(currentStyleKey)) {
              // Current style is not available, switch to normal (which should always be available)
              if (availableStyleKeys.has('normal')) {
                const normalTokenVar = `var(--recursica_tokens_font_styles_normal)`
                updateCssVar(fontStyleVar, normalTokenVar)
                setCurrentFontStyle('normal')
                requestAnimationFrame(() => {
                  window.dispatchEvent(
                    new CustomEvent('cssVarsUpdated', {
                      detail: { cssVars: [fontStyleVar] },
                    }),
                  )
                })
              }
            }
          }
        }
      }

      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [fontFamilyVar] },
          }),
        )
      })
    },
    [
      fontFamilyVar,
      componentName,
      textElementName,
      currentFontWeightToken,
      tokensFromVars,
      getAvailableWeightKeysForFont,
      fontWeightVar,
      currentFontStyle,
      fontStyleVar,
      getAvailableStyleKeysForFont,
    ],
  )

  const handleFontWeightChange = useCallback(
    (tokenCssVar: string) => {
      setCurrentFontWeightToken(tokenCssVar)
      const tokenValue = `var(${tokenCssVar})`
      updateCssVar(fontWeightVar, tokenValue)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [fontWeightVar] },
          }),
        )
      })
    },
    [fontWeightVar, componentName, textElementName],
  )

  const handleLetterSpacingChange = useCallback(
    (tokenCssVar: string) => {
      setCurrentLetterSpacingToken(tokenCssVar)
      const tokenValue = `var(${tokenCssVar})`
      updateCssVar(letterSpacingVar, tokenValue)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [letterSpacingVar] },
          }),
        )
      })
    },
    [letterSpacingVar],
  )

  const handleLineHeightChange = useCallback(
    (tokenCssVar: string) => {
      setCurrentLineHeightToken(tokenCssVar)
      const tokenValue = `var(${tokenCssVar})`
      updateCssVar(lineHeightVar, tokenValue)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [lineHeightVar] },
          }),
        )
      })
    },
    [lineHeightVar],
  )

  const handleFontSizeChange = useCallback(
    (tokenCssVar: string) => {
      setCurrentFontSizeToken(tokenCssVar)
      const tokenValue = `var(${tokenCssVar})`
      updateCssVar(fontSizeVar, tokenValue)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [fontSizeVar] },
          }),
        )
      })
    },
    [fontSizeVar, componentName, textElementName],
  )

  const handleTextDecorationChange = useCallback(
    (value: string) => {
      // CRITICAL: Log which CSS variable is being updated to verify it's the correct one
      const tokenValue = `var(--recursica_tokens_font_decorations_${value})`
      updateCssVar(textDecorationVar, tokenValue)
      // Update state immediately for UI responsiveness
      setCurrentTextDecoration(value)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [textDecorationVar] },
          }),
        )
      })
    },
    [textDecorationVar, componentName, textElementName],
  )

  const handleTextTransformChange = useCallback(
    (value: string) => {
      const tokenMap: Record<string, string> = {
        none: 'original',
        uppercase: 'uppercase',
        lowercase: 'lowercase',
        capitalize: 'titlecase',
        titlecase: 'titlecase',
      }
      const tokenShort = tokenMap[value] || value
      const tokenValue = `var(--recursica_tokens_font_cases_${tokenShort})`
      updateCssVar(textTransformVar, tokenValue)
      // Update state immediately for UI responsiveness
      setCurrentTextTransform(value)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [textTransformVar] },
          }),
        )
      })
    },
    [textTransformVar],
  )

  const handleFontStyleChange = useCallback(
    (value: string) => {
      const tokenValue = `var(--recursica_tokens_font_styles_${value})`
      updateCssVar(fontStyleVar, tokenValue)
      // Update state immediately for UI responsiveness
      setCurrentFontStyle(value)
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [fontStyleVar] },
          }),
        )
      })
    },
    [fontStyleVar],
  )

  // Get current indices for sliders
  const fontSizeIndex = fontSizes.findIndex((s) => s.cssVar === currentFontSizeToken)
  const fontWeightIndex = fontWeights.findIndex((w) => w.cssVar === currentFontWeightToken)
  const letterSpacingIndex = letterSpacings.findIndex((s) => s.cssVar === currentLetterSpacingToken)
  const lineHeightIndex = lineHeights.findIndex((h) => h.cssVar === currentLineHeightToken)

  return (
    <div className="text-style-toolbar">
      {/* Font Family - Always visible */}
      {fontFamilies.length > 0 && isAllowed('font-family') && (
        <div className="text-style-control">
          <Dropdown
            items={fontFamilies.map((family) => ({
              value: family.cssVar,
              label: family.label,
            }))}
            value={currentFontFamily}
            onChange={(selectedCssVar) => {
              if (selectedCssVar) {
                handleFontFamilyChange(selectedCssVar)
              }
            }}
            label="Font"
            layer="layer-3"
            layout="stacked"
            disableTopBottomMargin={true}
            disabled={fontFamilyGlobalRef.isAttached}
            editIcon={fontFamilyGlobalRef.editIcon}
            onEditIconClick={fontFamilyGlobalRef.handleGlobeClick}
            editIconTitle={fontFamilyGlobalRef.editIconTitle}
          />
        </div>
      )}

      {/* Font Size - Always visible */}
      {fontSizes.length > 0 && isAllowed('font-size') && (
        <div className="text-style-control">
          <Slider
            value={fontSizeIndex >= 0 ? fontSizeIndex : 0}
            onChange={(val) => {
              const idx = typeof val === 'number' ? val : val[0]
              const roundedIdx = Math.round(idx)
              const token = fontSizes[roundedIdx]
              if (token) {
                handleFontSizeChange(token.cssVar)
              }
            }}
            onChangeCommitted={(val) => {
              const idx = typeof val === 'number' ? val : val[0]
              const roundedIdx = Math.round(idx)
              const token = fontSizes[roundedIdx]
              if (token) {
                handleFontSizeChange(token.cssVar)
              }
            }}
            min={0}
            max={fontSizes.length - 1}
            step={1}
            type="discrete"
            layer={(selectedLayer as any) || 'layer-0'}
            layout="stacked"
            showInput={false}
            showValueLabel={true}
            valueLabel={(val) => {
              const token = fontSizes[Math.round(val)]
              return token?.label || String(val)
            }}
            minLabel={fontSizes[0]?.label || '2Xs'}
            maxLabel={fontSizes[fontSizes.length - 1]?.label || '6Xl'}
            showMinMaxLabels={false}
            disabled={fontSizeGlobalRef.isAttached}
            label={
              <Label
                layer="layer-3"
                layout="stacked"
                editIcon={fontSizeGlobalRef.editIcon}
                onEditIconClick={fontSizeGlobalRef.handleGlobeClick}
                editIconTitle={fontSizeGlobalRef.editIconTitle}
              >
                Size
              </Label>
            }
          />
        </div>
      )}

      {/* Show All Properties Button - Only shown when not showing all and no property restrictions are specified */}
      {!showAllProperties && !allowedProps && (
        <div className="text-style-control">
          <Button
            onClick={() => setExpandedAllProperties(true)}
            variant="outline"
            size="small"
            layer="layer-0"
            style={{
              width: '100%',
            }}
          >
            Show all properties
          </Button>
        </div>
      )}

      {/* Additional Properties - Only shown when showAllProperties is true */}
      {showAllProperties && (
        <>
          {/* Font Weight */}
          {fontWeights.length > 0 && isAllowed('font-weight') && (
            <div className="text-style-control">
              <Slider
                value={fontWeightIndex >= 0 ? fontWeightIndex : 0}
                onChange={(val) => {
                  const idx = typeof val === 'number' ? val : val[0]
                  const roundedIdx = Math.round(idx)
                  const token = fontWeights[roundedIdx]
                  if (token) {
                    handleFontWeightChange(token.cssVar)
                  }
                }}
                onChangeCommitted={(val) => {
                  const idx = typeof val === 'number' ? val : val[0]
                  const roundedIdx = Math.round(idx)
                  const token = fontWeights[roundedIdx]
                  if (token) {
                    handleFontWeightChange(token.cssVar)
                  }
                }}
                min={0}
                max={fontWeights.length - 1}
                step={1}
                type="discrete"
                layer={(selectedLayer as any) || 'layer-0'}
                layout="stacked"
                showInput={false}
                showValueLabel={true}
                valueLabel={(val) => {
                  const token = fontWeights[Math.round(val)]
                  return token?.label || String(val)
                }}
                minLabel={fontWeights[0]?.label || 'Thin'}
                maxLabel={fontWeights[fontWeights.length - 1]?.label || 'Black'}
                showMinMaxLabels={false}
                disabled={fontWeightGlobalRef.isAttached}
                label={
                  <Label
                    layer="layer-3"
                    layout="stacked"
                    editIcon={fontWeightGlobalRef.editIcon}
                    onEditIconClick={fontWeightGlobalRef.handleGlobeClick}
                    editIconTitle={fontWeightGlobalRef.editIconTitle}
                  >
                    Weight
                  </Label>
                }
              />
            </div>
          )}

          {/* Letter Spacing */}
          {letterSpacings.length > 0 && isAllowed('letter-spacing') && (
            <div className="text-style-control">
              <Slider
                value={letterSpacingIndex >= 0 ? letterSpacingIndex : 0}
                onChange={(val) => {
                  const idx = typeof val === 'number' ? val : val[0]
                  const roundedIdx = Math.round(idx)
                  const token = letterSpacings[roundedIdx]
                  if (token) {
                    handleLetterSpacingChange(token.cssVar)
                  }
                }}
                onChangeCommitted={(val) => {
                  const idx = typeof val === 'number' ? val : val[0]
                  const roundedIdx = Math.round(idx)
                  const token = letterSpacings[roundedIdx]
                  if (token) {
                    handleLetterSpacingChange(token.cssVar)
                  }
                }}
                min={0}
                max={letterSpacings.length - 1}
                step={1}
                type="discrete"
                layer={(selectedLayer as any) || 'layer-0'}
                layout="stacked"
                showInput={false}
                showValueLabel={true}
                valueLabel={(val) => {
                  const token = letterSpacings[Math.round(val)]
                  return token?.label || String(val)
                }}
                minLabel={letterSpacings[0]?.label || 'Tight'}
                maxLabel={letterSpacings[letterSpacings.length - 1]?.label || 'Wide'}
                showMinMaxLabels={false}
                disabled={letterSpacingGlobalRef.isAttached}
                label={
                  <Label
                    layer="layer-3"
                    layout="stacked"
                    editIcon={letterSpacingGlobalRef.editIcon}
                    onEditIconClick={letterSpacingGlobalRef.handleGlobeClick}
                    editIconTitle={letterSpacingGlobalRef.editIconTitle}
                  >
                    Letter spacing
                  </Label>
                }
              />
            </div>
          )}

          {/* Line Height */}
          {lineHeights.length > 0 && isAllowed('line-height') && (
            <div className="text-style-control">
              <Slider
                value={lineHeightIndex >= 0 ? lineHeightIndex : 0}
                onChange={(val) => {
                  const idx = typeof val === 'number' ? val : val[0]
                  const roundedIdx = Math.round(idx)
                  const token = lineHeights[roundedIdx]
                  if (token) {
                    handleLineHeightChange(token.cssVar)
                  }
                }}
                onChangeCommitted={(val) => {
                  const idx = typeof val === 'number' ? val : val[0]
                  const roundedIdx = Math.round(idx)
                  const token = lineHeights[roundedIdx]
                  if (token) {
                    handleLineHeightChange(token.cssVar)
                  }
                }}
                min={0}
                max={lineHeights.length - 1}
                step={1}
                type="discrete"
                layer={(selectedLayer as any) || 'layer-0'}
                layout="stacked"
                showInput={false}
                showValueLabel={true}
                valueLabel={(val) => {
                  const token = lineHeights[Math.round(val)]
                  return token?.label || String(val)
                }}
                minLabel={lineHeights[0]?.label || 'Tight'}
                maxLabel={lineHeights[lineHeights.length - 1]?.label || 'Loose'}
                showMinMaxLabels={false}
                disabled={lineHeightGlobalRef.isAttached}
                label={
                  <Label
                    layer="layer-3"
                    layout="stacked"
                    editIcon={lineHeightGlobalRef.editIcon}
                    onEditIconClick={lineHeightGlobalRef.handleGlobeClick}
                    editIconTitle={lineHeightGlobalRef.editIconTitle}
                  >
                    Line height
                  </Label>
                }
              />
            </div>
          )}

          {/* Font Style (Italics) - Only show if there are multiple options */}
          {fontStyleOptions.length > 1 && isAllowed('font-style') && (
            <div className="text-style-control">
              <Label
                layer="layer-3"
                layout="stacked"
                editIcon={fontStyleGlobalRef.editIcon}
                onEditIconClick={fontStyleGlobalRef.handleGlobeClick}
                editIconTitle={fontStyleGlobalRef.editIconTitle}
              >
                Style
              </Label>
              <SegmentedControl
                items={fontStyleOptions}
                value={currentFontStyle}
                onChange={handleFontStyleChange}
                layer="layer-3"
                showLabel={false}
                disabled={fontStyleGlobalRef.isAttached}
              />
            </div>
          )}

          {/* Text Decoration - Moved below Style */}
          {isAllowed('text-decoration') && (
            <div className="text-style-control">
              <Label
                layer="layer-3"
                layout="stacked"
                editIcon={textDecorationGlobalRef.editIcon}
                onEditIconClick={textDecorationGlobalRef.handleGlobeClick}
                editIconTitle={textDecorationGlobalRef.editIconTitle}
              >
                Decoration
              </Label>
              <SegmentedControl
                items={textDecorationOptions}
                value={currentTextDecoration}
                onChange={handleTextDecorationChange}
                layer="layer-3"
                showLabel={false}
                disabled={textDecorationGlobalRef.isAttached}
              />
            </div>
          )}

          {/* Text Transform */}
          {isAllowed('text-transform') && (
            <div className="text-style-control">
              <Label
                layer="layer-3"
                layout="stacked"
                editIcon={textTransformGlobalRef.editIcon}
                onEditIconClick={textTransformGlobalRef.handleGlobeClick}
                editIconTitle={textTransformGlobalRef.editIconTitle}
              >
                Case
              </Label>
              <SegmentedControl
                items={textTransformOptions}
                value={currentTextTransform}
                onChange={handleTextTransformChange}
                layer="layer-3"
                showLabel={false}
                disabled={textTransformGlobalRef.isAttached}
              />
            </div>
          )}
        </>
      )}
    </div>
  )
}
