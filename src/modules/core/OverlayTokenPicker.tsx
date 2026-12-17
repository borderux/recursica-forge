import { useMemo } from 'react'
import { useVars } from '../vars/VarsContext'
import { useThemeMode } from '../theme/ThemeModeContext'
import { readCssVar, readCssVarResolved } from '../../core/css/readCssVar'
import { useCssVarsRevision } from '../../components/hooks/useCssVar'
import { removeCssVar, updateCssVar } from '../../core/css/updateCssVar'
import FloatingPalette from '../toolbar/menu/floating-palette/FloatingPalette'
import Dropdown from '../toolbar/menu/dropdown/Dropdown'
import { Label } from '../../components/adapters/Label'
import './OverlayTokenPicker.css'
import { getVarsStore } from '../../core/store/varsStore'
import { brandModes } from '../../core/types/brand'
import {
  ensureObject,
  isJsonObject,
  objectAt,
  type JsonObject,
  type JsonValue,
} from '../../core/types/json'
import {
  tokenOpacity,
  paletteCore,
  palette,
  layerProperty,
  layerText,
  state,
} from '../../core/css/cssVarBuilder'

interface OverlayTokenPickerProps {
  anchorElement: HTMLElement | null
  onClose: () => void
}

/** The object holding `light` / `dark` in a theme copy: `brand.modes`, or the legacy shape. */
function themeCopyModes(themeCopy: JsonObject): JsonObject {
  const root = objectAt(themeCopy, 'brand') ?? themeCopy
  return objectAt(root, 'modes') ?? root
}

/** Returns the theme's `modes.<modeKey>.states.overlay` object, creating any missing levels. */
function ensureOverlayState(modes: JsonObject, modeKey: string): JsonObject {
  return ensureObject(ensureObject(ensureObject(modes, modeKey), 'states'), 'overlay')
}

/** The opacity token group, under its current or legacy name. */
const opacityTokens = (tokensJson: JsonValue | undefined) =>
  objectAt(tokensJson, 'tokens', 'opacities') ?? objectAt(tokensJson, 'tokens', 'opacity') ?? {}

export default function OverlayTokenPicker({ anchorElement, onClose }: OverlayTokenPickerProps) {
  const { tokens: tokensJson, theme: themeJson } = useVars()
  const { mode: modeLower } = useThemeMode()

  useCssVarsRevision()

  const overlayColorVar = state(modeLower, 'overlay_color')
  const overlayOpacityVar = state(modeLower, 'overlay_opacity')

  // Get opacity tokens and build dropdown options
  const opacityOptions = useMemo(() => {
    const src = opacityTokens(tokensJson)
    const list: Array<{ key: string; label: string; tokenName: string }> = Object.keys(src)
      .filter((k) => !k.startsWith('$') && !k.startsWith('elevation-'))
      .map((k) => {
        const v = objectAt(src, k)?.$value
        const num = typeof v === 'number' ? v : Number(v)
        const percentage = Math.round((num <= 1 ? num : num / 100) * 100)
        const label = k.charAt(0).toUpperCase() + k.slice(1).replace(/-/g, ' ')
        return {
          key: k,
          label: `${label} (${percentage}%)`,
          tokenName: `opacity/${k}`,
          value: num, // Store the numeric value for filtering and sorting
        }
      })
      .filter((it) => Number.isFinite(it.value)) // Filter by value, not key
      .map(({ value, ...rest }) => rest) // Remove value from final objects
    list.sort((a, b) => {
      const aVal = objectAt(src, a.key)?.$value
      const bVal = objectAt(src, b.key)?.$value
      const aNum = typeof aVal === 'number' ? aVal : Number(aVal)
      const bNum = typeof bVal === 'number' ? bVal : Number(bVal)
      return aNum - bNum
    })
    return list
  }, [tokensJson])

  // Extract current opacity token from CSS variable
  const extractTokenFromCssVar = (cssVar: string): string | null => {
    const rawValue = readCssVar(cssVar)
    if (!rawValue) return null

    let match = rawValue.match(/var\(--(?:recursica-)?tokens-opacities?-([^)]+)\)/)
    if (match) return match[1]

    const resolvedValue = readCssVarResolved(cssVar)
    if (resolvedValue) {
      match = resolvedValue.match(/var\(--(?:recursica-)?tokens-opacities?-([^)]+)\)/)
      if (match) return match[1]

      const resolvedNum = parseFloat(resolvedValue)
      if (!isNaN(resolvedNum)) {
        const normalized = resolvedNum <= 1 ? resolvedNum : resolvedNum / 100
        for (const [key, val] of Object.entries(opacityTokens(tokensJson))) {
          if (key.startsWith('$')) continue
          const v = isJsonObject(val) ? val.$value : undefined
          const num = typeof v === 'number' ? v : Number(v)
          const tokenNormalized = num <= 1 ? num : num / 100
          if (Math.abs(tokenNormalized - normalized) < 0.01) {
            return key
          }
        }
      }
    }
    return null
  }

  const readCurrentOpacitySelection = (): string => {
    const tokenKey = extractTokenFromCssVar(overlayOpacityVar)
    if (tokenKey) return tokenKey
    // If no token found, try to find by value
    const resolvedValue = readCssVarResolved(overlayOpacityVar)
    if (resolvedValue) {
      const resolvedNum = parseFloat(resolvedValue)
      if (!isNaN(resolvedNum)) {
        const normalized = resolvedNum <= 1 ? resolvedNum : resolvedNum / 100
        for (const [key, val] of Object.entries(opacityTokens(tokensJson))) {
          if (key.startsWith('$')) continue
          const v = isJsonObject(val) ? val.$value : undefined
          const num = typeof v === 'number' ? v : Number(v)
          const tokenNormalized = num <= 1 ? num : num / 100
          if (Math.abs(tokenNormalized - normalized) < 0.01) {
            return key
          }
        }
      }
    }
    return opacityOptions[0]?.key || ''
  }

  const selectedOpacity = readCurrentOpacitySelection()

  // Handle opacity selection from dropdown
  const handleOpacitySelect = (key: string) => {
    const option = opacityOptions.find((o) => o.key === key)
    if (option) {
      const tokenKey = option.key
      const opacityCssVar = tokenOpacity(tokenKey)

      // Update CSS var
      updateCssVar(overlayOpacityVar, `var(${opacityCssVar})`)

      // Update theme JSON
      if (themeJson) {
        try {
          const themeCopy = getVarsStore().getLatestThemeCopy()
          const modes = themeCopyModes(themeCopy)

          ensureOverlayState(modes, modeLower).opacity = {
            $type: 'number',
            $value: `{tokens.opacities.${tokenKey}}`,
          }

          getVarsStore().setThemeSilent(themeCopy)
        } catch (err) {
          console.error('Failed to update theme JSON for overlay opacity:', err)
        }
      }
    }
  }

  // Get core colors
  const coreColors = useMemo(() => {
    const colors: Array<{ key: string; cssVar: string; label: string }> = []
    const modes = brandModes(themeJson)
    const coreColorsRaw =
      objectAt(modes, modeLower, 'palettes', 'core-colors') ??
      objectAt(modes, modeLower, 'palettes', 'core') ??
      {}
    const coreColorsObj = objectAt(coreColorsRaw, '$value') ?? coreColorsRaw

    // Add interactive color (flat structure: tone directly under interactive)
    if (coreColorsObj.interactive) {
      const interactive = objectAt(coreColorsObj, 'interactive')
      if (interactive?.tone) {
        colors.push({
          key: 'interactive',
          cssVar: paletteCore(modeLower, 'interactive-tone'),
          label: 'Interactive',
        })
      }
    }

    // Add other core colors
    const coreColorKeys = ['high-contrast', 'low-contrast', 'alert', 'warning', 'success']
    coreColorKeys.forEach((colorKey) => {
      if (coreColorsObj[colorKey]) {
        colors.push({
          key: colorKey,
          cssVar: paletteCore(modeLower, `${colorKey}-tone`),
          label: colorKey.charAt(0).toUpperCase() + colorKey.slice(1),
        })
      }
    })
    return colors
  }, [themeJson, modeLower])

  // Get palette keys and levels for color picker
  const { palettes } = useVars()
  const paletteKeys = useMemo(() => {
    const dynamic = palettes?.dynamic?.map((p) => p.key) || []
    const staticPalettes: string[] = []
    const modes = brandModes(themeJson)
    const lightPal =
      objectAt(modes, 'light', 'palettes') ?? objectAt(modes, 'light', 'palette') ?? {}
    Object.keys(lightPal).forEach((k) => {
      if (k !== 'core' && k !== 'core-colors' && !dynamic.includes(k)) {
        staticPalettes.push(k)
      }
    })
    return Array.from(new Set([...dynamic, ...staticPalettes]))
  }, [palettes, themeJson])

  const paletteLevels = useMemo(() => {
    const levels: Record<string, string[]> = {}
    const modes = brandModes(themeJson)
    const modePal =
      objectAt(modes, modeLower, 'palettes') ?? objectAt(modes, modeLower, 'palette') ?? {}

    paletteKeys.forEach((pk) => {
      const palette = objectAt(modePal, pk)
      if (palette) {
        const $value = objectAt(palette, '$value') ?? palette
        const keys = Object.keys($value).filter((k) => !k.startsWith('$'))
        levels[pk] = keys
      }
    })
    return levels
  }, [paletteKeys, themeJson, modeLower])

  // Build palette CSS var
  const buildPaletteCssVar = (paletteKey: string, level: string): string => {
    const normalizedLevel = level === 'primary' ? 'default' : level
    return palette(modeLower, paletteKey, normalizedLevel, 'color_tone')
  }

  // Check if a palette swatch is selected
  const isSwatchSelected = (paletteCssVar: string): boolean => {
    const currentValue = readCssVarResolved(overlayColorVar)
    if (!currentValue) return false

    const paletteValue = readCssVarResolved(paletteCssVar)
    if (!paletteValue) return false

    return currentValue === paletteValue
  }

  // Handle core color selection
  const handleCoreColorSelect = (coreColorCssVar: string, coreColorKey: string) => {
    try {
      // Update CSS var directly (same as palette colors)
      const cssVarValue = `var(${coreColorCssVar})`
      updateCssVar(overlayColorVar, cssVarValue, tokensJson)

      // Update theme JSON
      if (themeJson) {
        try {
          const themeCopy = getVarsStore().getLatestThemeCopy()
          const modes = themeCopyModes(themeCopy)
          const overlay = ensureOverlayState(modes, modeLower)

          // Handle interactive colors
          if (coreColorKey === 'interactive') {
            overlay.color = {
              $type: 'color',
              $value: `{brand.modes.${modeLower}.palettes.core-colors.interactive.tone}`,
            }
          } else {
            // For non-interactive core colors (black, white, alert, warning, success),
            // use the reference format with .tone to match the CSS variable format
            // This will resolve to: var(--recursica_brand_palettes_core_${coreColorKey}_color_tone)
            overlay.color = {
              $type: 'color',
              $value: `{brand.palettes.core-colors.${coreColorKey}.tone}`,
            }
          }

          getVarsStore().setThemeSilent(themeCopy)
        } catch (err) {
          console.error('Failed to update theme JSON for overlay color:', err)
        }
      }

      // Dispatch event
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [overlayColorVar] },
          }),
        )
      }, 0)
    } catch (err) {
      console.error('Failed to set overlay color:', err)
    }
  }

  // Handle palette color selection
  const handleColorSelect = (paletteCssVar: string, paletteKey: string, level: string) => {
    try {
      // Update CSS var
      updateCssVar(overlayColorVar, `var(${paletteCssVar})`, tokensJson)

      // Update theme JSON
      if (themeJson) {
        try {
          const themeCopy = getVarsStore().getLatestThemeCopy()
          const modes = themeCopyModes(themeCopy)
          const cssLevel = level === 'primary' ? 'default' : level

          ensureOverlayState(modes, modeLower).color = {
            $type: 'color',
            $value: `{brand.modes.${modeLower}.palettes.${paletteKey}.${cssLevel}.color.tone}`,
          }

          getVarsStore().setThemeSilent(themeCopy)
        } catch (err) {
          console.error('Failed to update theme JSON for overlay color:', err)
        }
      }

      // Dispatch event
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars: [overlayColorVar] },
          }),
        )
      }, 0)
    } catch (err) {
      console.error('Failed to set overlay color:', err)
    }
  }

  const toTitle = (str: string): string => {
    return str
      .split(/[-_]/)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ')
  }

  const swatch = 24
  const gap = 4

  // Collect all swatches in a flat list (no palette grouping)
  const allSwatches: Array<{
    cssVar: string
    key: string
    label: string
    type: 'core' | 'palette'
    paletteKey?: string
    level?: string
    coreColorKey?: string
  }> = []

  // Add core colors
  coreColors.forEach((cc) => {
    allSwatches.push({
      cssVar: cc.cssVar,
      key: `core-${cc.key}`,
      label: cc.label,
      type: 'core' as const,
      coreColorKey: cc.key,
    })
  })

  // Add all palette swatches
  paletteKeys.forEach((pk) => {
    ;(paletteLevels[pk] || []).forEach((level) => {
      const paletteCssVar = buildPaletteCssVar(pk, level)
      allSwatches.push({
        cssVar: paletteCssVar,
        key: `${pk}::${level}`, // Use :: as separator to avoid conflicts with hyphens in palette keys
        label: `${toTitle(pk)} / ${level}`,
        type: 'palette',
        paletteKey: pk,
        level: level,
      })
    })
  })

  if (!anchorElement) return null

  return (
    <FloatingPalette
      anchorElement={anchorElement}
      title="Choose overlay tokens"
      onClose={onClose}
      draggable={true}
      className="overlay-token-picker"
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--recursica_brand_dimensions_gutters_vertical)',
        }}
      >
        {/* Opacity Dropdown */}
        <div>
          <Label
            layer="layer-3"
            style={{ marginBottom: 'var(--recursica_brand_dimensions_general_sm)' }}
          >
            Opacity
          </Label>
          <Dropdown
            trigger={
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  window.openOpacityPicker?.(e.currentTarget, overlayOpacityVar)
                }}
                style={{
                  width: '100%',
                  padding: `var(--recursica_brand_dimensions_general_sm) var(--recursica_brand_dimensions_general_md)`,
                  border: `1px solid var(${layerProperty(modeLower, 2, 'border-color')})`,
                  borderRadius: 'var(--recursica_brand_dimensions_border-radii_sm)',
                  backgroundColor: `var(${layerProperty(modeLower, 2, 'surface')})`,
                  color: `var(${layerText(modeLower, 2, 'color')})`,
                  fontFamily: 'var(--recursica_brand_typography_body-font-family)',
                  fontSize: 'var(--recursica_brand_typography_body-font-size)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  {opacityOptions.find((o) => o.key === selectedOpacity)?.label || 'Select...'}
                </span>
                <span style={{ fontSize: '12px' }}>▼</span>
              </button>
            }
            items={opacityOptions.map((o) => ({ key: o.key, label: o.label }))}
            onSelect={handleOpacitySelect}
          />
        </div>

        {/* Color Swatches - Flat list, no palette grouping */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: gap }}>
          {/* None option */}
          <div
            title="None"
            onClick={(e) => {
              e.stopPropagation()
              try {
                removeCssVar(overlayColorVar)

                if (themeJson) {
                  const themeCopy = getVarsStore().getLatestThemeCopy()
                  const overlay = objectAt(
                    themeCopyModes(themeCopy),
                    modeLower,
                    'states',
                    'overlay',
                  )

                  if (overlay) {
                    delete overlay.color
                    getVarsStore().setThemeSilent(themeCopy)
                  }
                }

                setTimeout(() => {
                  window.dispatchEvent(
                    new CustomEvent('cssVarsUpdated', {
                      detail: { cssVars: [overlayColorVar] },
                    }),
                  )
                }, 0)
              } catch (err) {
                console.error('Failed to set none:', err)
              }
            }}
            style={{
              position: 'relative',
              width: swatch,
              height: swatch,
              cursor: 'pointer',
              border: `1px solid var(${palette(modeLower, 'neutral', '500', 'color_tone')})`,
              flex: '0 0 auto',
              borderRadius: 0,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                background: `var(--recursica_brand_modes_${modeLower}_layers_layer-3_properties_surface)`,
                position: 'relative',
              }}
            >
              <svg
                width={swatch}
                height={swatch}
                viewBox={`0 0 ${swatch} ${swatch}`}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                }}
              >
                <line
                  x1="2"
                  y1="2"
                  x2={swatch - 2}
                  y2={swatch - 2}
                  stroke={`var(${palette(modeLower, 'neutral', '500', 'color_tone')})`}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* All swatches in flat list */}
          {allSwatches.map((swatchItem) => {
            const isSelected = isSwatchSelected(swatchItem.cssVar)
            const handleClick = () => {
              if (swatchItem.type === 'core' && swatchItem.coreColorKey) {
                handleCoreColorSelect(swatchItem.cssVar, swatchItem.coreColorKey)
              } else if (
                swatchItem.type === 'palette' &&
                swatchItem.paletteKey &&
                swatchItem.level
              ) {
                handleColorSelect(swatchItem.cssVar, swatchItem.paletteKey, swatchItem.level)
              }
            }

            return (
              <div
                key={swatchItem.key}
                title={swatchItem.label}
                onClick={(e) => {
                  e.stopPropagation()
                  e.preventDefault()
                  handleClick()
                }}
                style={{
                  position: 'relative',
                  width: swatch,
                  height: swatch,
                  cursor: 'pointer',
                  border: isSelected
                    ? `2px solid var(${paletteCore(modeLower, 'high-contrast')})`
                    : `1px solid var(${palette(modeLower, 'neutral', '500', 'color_tone')})`,
                  flex: '0 0 auto',
                  padding: isSelected ? '1px' : '0',
                  borderRadius: isSelected ? '5px' : '0',
                  boxSizing: 'border-box',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    background: `var(${swatchItem.cssVar})`,
                    borderRadius: isSelected ? '4px' : '0',
                  }}
                />
              </div>
            )
          })}
        </div>
      </div>
    </FloatingPalette>
  )
}
