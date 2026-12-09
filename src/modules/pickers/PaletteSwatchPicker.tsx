import { useMemo, useState, useEffect, useRef } from 'react'
import { useVars } from '../vars/VarsContext'
import { updateCssVar, removeCssVar } from '../../core/css/updateCssVar'
import { readCssVar, readCssVarResolved } from '../../core/css/readCssVar'
import { useThemeMode } from '../theme/ThemeModeContext'
import { iconNameToReactComponent } from '../components/iconUtils'
import { Dropdown } from '../../components/adapters/Dropdown'
// SHIM for adapter gap 2.1 (docs/ADAPTER_CAPABILITY_GAPS.md): @recursica/adapter-mantine-v8's
// Modal is a centred Mantine Modal with no anchored placement and no dragging, so driving this
// picker through it put it centre-screen and pinned it there. Forge's own FloatingPalette does
// anchored placement + dragging and is already what ColorTokenPicker uses, so both pickers now
// share one overlay. Revert to the adapter's Modal once it can anchor to a trigger and drag.
import FloatingPalette from '../toolbar/menu/floating-palette/FloatingPalette'
import { Label } from '../../components/adapters/Label'
import { getGlobalCssVar } from '../../components/utils/cssVarNames'
import { getVarsStore } from '../../core/store/varsStore'
import {
  tokenOpacity,
  parseBrandCssVar,
  unwrapVar,
  parseTokenCssVar,
} from '../../core/css/cssVarBuilder'
export default function PaletteSwatchPicker({
  onSelect,
}: {
  onSelect?: (cssVarName: string) => void
}) {
  const { palettes, theme: themeJson, tokens: tokensJson } = useVars()
  const { mode } = useThemeMode()
  const modeLower = mode.toLowerCase()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [targetCssVar, setTargetCssVar] = useState<string | null>(null)
  const [targetCssVars, setTargetCssVars] = useState<string[]>([])
  const [targetOpacityCssVar, setTargetOpacityCssVar] = useState<string | null>(null)
  const [showOpacityDropdown, setShowOpacityDropdown] = useState(false)
  const [showNone, setShowNone] = useState(true)
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: -9999, left: -9999 })
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const firstHexMatchRef = useRef<string | null>(null)
  const [activeOnSelect, setActiveOnSelect] = useState<((cssVarName: string) => void) | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  const closePicker = () => {
    setAnchor(null)
    setActiveOnSelect(null)
  }

  // Keyboard nav inside the swatch grid: arrow keys move focus geometrically
  // between swatches, Escape closes. Swatches use tabIndex=-1 so Tab / Shift+Tab
  // exit the grid (Shift+Tab lands on the modal's close button).
  const handleGridKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closePicker()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    const container = gridRef.current
    if (!container) return
    const swatches = Array.from(container.querySelectorAll<HTMLElement>('.palette-swatch'))
    if (swatches.length === 0) return
    const cur = document.activeElement as HTMLElement
    if (!swatches.includes(cur)) {
      e.preventDefault()
      swatches[0].focus()
      return
    }
    e.preventDefault()
    const c = cur.getBoundingClientRect()
    const ccx = c.left + c.width / 2
    const ccy = c.top + c.height / 2
    let best: HTMLElement | null = null
    let bestScore = Infinity
    for (const el of swatches) {
      if (el === cur) continue
      const r = el.getBoundingClientRect()
      const dx = r.left + r.width / 2 - ccx
      const dy = r.top + r.height / 2 - ccy
      let primary: number, cross: number
      if (e.key === 'ArrowRight') {
        if (dx <= 1) continue
        primary = dx
        cross = Math.abs(dy)
      } else if (e.key === 'ArrowLeft') {
        if (dx >= -1) continue
        primary = -dx
        cross = Math.abs(dy)
      } else if (e.key === 'ArrowDown') {
        if (dy <= 1) continue
        primary = dy
        cross = Math.abs(dx)
      } else if (e.key === 'ArrowUp') {
        if (dy >= -1) continue
        primary = -dy
        cross = Math.abs(dx)
      } else continue
      const score = primary + cross * 3
      if (score < bestScore) {
        bestScore = score
        best = el
      }
    }
    best?.focus()
  }

  // When the picker opens (and is positioned), move focus to the selected swatch.
  useEffect(() => {
    if (!anchor || pos.top === -9999) return
    const t = setTimeout(() => {
      const container = gridRef.current
      if (!container) return
      // Selected swatches render with a rounded selection border (5px radius); focus that one.
      const all = Array.from(container.querySelectorAll<HTMLElement>('.palette-swatch'))
      const sel = all.find((el) => getComputedStyle(el).borderTopLeftRadius.startsWith('5'))
      ;(sel || all[0])?.focus()
    }, 40)
    return () => clearTimeout(t)
  }, [anchor, pos.top])

  // Reset firstHexMatchRef when target changes so hex-based selection works correctly for each picker session
  useEffect(() => {
    firstHexMatchRef.current = null
  }, [targetCssVar])

  // Close picker when mode changes or event received
  useEffect(() => {
    const handleCloseAll = () => {
      setAnchor(null)
      setTargetCssVar(null)
      setTargetCssVars([])
      setTargetOpacityCssVar(null)
      setShowOpacityDropdown(false)
      setShowNone(true)
      setActiveOnSelect(null)
    }
    window.addEventListener('closeAllPickersAndPanels', handleCloseAll)
    return () => window.removeEventListener('closeAllPickersAndPanels', handleCloseAll)
  }, [])

  // Listen for CSS variable updates/resets to refresh selection state (the highlighted swatch).
  useEffect(() => {
    const handleRefresh = () => {
      setRefreshTrigger((prev) => prev + 1)
    }
    window.addEventListener('cssVarsUpdated', handleRefresh)
    window.addEventListener('cssVarsReset', handleRefresh)
    return () => {
      window.removeEventListener('cssVarsUpdated', handleRefresh)
      window.removeEventListener('cssVarsReset', handleRefresh)
    }
  }, [])

  const paletteKeys = useMemo(() => {
    const dynamic = palettes?.dynamic?.map((p) => p.key) || []
    const staticPalettes: string[] = []
    try {
      const root: any = (themeJson as any)?.brand ? (themeJson as any).brand : themeJson
      const modes = root?.modes || root
      const modePal: any = modes?.[modeLower]?.palettes || modes?.[modeLower]?.palette || {}
      Object.keys(modePal).forEach((k) => {
        if (k !== 'core' && k !== 'core-colors' && !dynamic.includes(k)) {
          staticPalettes.push(k)
        }
      })
    } catch {}
    return Array.from(new Set([...dynamic, ...staticPalettes]))
  }, [palettes, themeJson])

  // Get opacity tokens and build dropdown options
  const opacityOptions = useMemo(() => {
    const src = (tokensJson as any)?.tokens?.opacities || (tokensJson as any)?.tokens?.opacity || {}
    const list: Array<{ key: string; label: string }> = Object.keys(src)
      .filter((k) => !k.startsWith('$') && !k.startsWith('elevation-'))
      .map((k) => {
        const v = src[k]?.$value
        const num = typeof v === 'number' ? v : Number(v)
        const percentage = Math.round((num <= 1 ? num : num / 100) * 100)
        const label = k.charAt(0).toUpperCase() + k.slice(1).replace(/-/g, ' ')
        return {
          key: k,
          label: `${label} (${percentage}%)`,
          value: num,
        }
      })
      .filter((it) => Number.isFinite(it.value))
      .sort((a, b) => a.value - b.value)
      .map(({ key, label }) => ({ key, label }))
    return list
  }, [tokensJson])

  const extractTokenFromCssVar = (cssVar: string): string | null => {
    try {
      const rawValue = readCssVar(cssVar)
      if (!rawValue) return null
      const parsed = parseTokenCssVar(rawValue)
      if (parsed && parsed.type === 'opacity') return parsed.key
      const resolvedValue = readCssVarResolved(cssVar)
      if (resolvedValue) {
        // Fallback: match by value if direct reference not found
        const val = parseFloat(resolvedValue)
        const src =
          (tokensJson as any)?.tokens?.opacities || (tokensJson as any)?.tokens?.opacity || {}
        for (const [k, v] of Object.entries(src)) {
          if (k.startsWith('$')) continue
          const vVal = (v as any).$value
          const vNum = typeof vVal === 'number' ? vVal : parseFloat(vVal)
          if (Math.abs(vNum - val) < 0.01 || Math.abs(vNum / 100 - val) < 0.01) {
            return k
          }
        }

        const resolvedParsed = parseTokenCssVar(resolvedValue)
        if (resolvedParsed && resolvedParsed.type === 'opacity') return resolvedParsed.key
      }
    } catch {}
    return null
  }

  const [selectedOpacity, setSelectedOpacity] = useState('')

  const currentOpacityToken = useMemo(() => {
    if (!targetOpacityCssVar) return ''
    return extractTokenFromCssVar(targetOpacityCssVar) || ''
  }, [targetOpacityCssVar, refreshTrigger])

  useEffect(() => {
    setSelectedOpacity(currentOpacityToken)
  }, [currentOpacityToken])

  const buildPaletteCssVar = (paletteKey: string, level: string): string => {
    return `--recursica_brand_palettes_${paletteKey}_${level}_color_tone`
  }

  // Find the first palette swatch (excluding core) whose resolved colour matches a hex.
  // Mirrors PaletteColorControl.findPaletteForToken so the picker highlight always agrees
  // with the shown label — used for on-tone refs, which the resolver flattens to a token.
  const findFirstPaletteMatchForHex = (hex: string): { pk: string; level: string } | null => {
    const norm = hex.trim().toLowerCase()
    if (!/^#[0-9a-f]{6}$/i.test(norm)) return null
    const root: any = (themeJson as any)?.brand ? (themeJson as any).brand : themeJson
    const modes = root?.modes || root
    for (const pk of paletteKeys) {
      const pal: any = modes?.[modeLower]?.palettes?.[pk] || modes?.[modeLower]?.palette?.[pk] || {}
      const levels = Object.keys(pal).filter((k) => /^\d+$/.test(k))
      for (const level of levels) {
        const h = readCssVarResolved(buildPaletteCssVar(pk, level))
        if (h && h.trim().toLowerCase() === norm) return { pk, level }
      }
    }
    return null
  }

  const targetResolvedValue = useMemo(() => {
    if (!targetCssVar) return null
    const resolved = readCssVarResolved(targetCssVar)
    const direct = readCssVar(targetCssVar)
    return { resolved, direct }
  }, [targetCssVar, refreshTrigger])

  const selectedPaletteSwatch = useMemo(() => {
    if (!targetResolvedValue || !targetCssVar) return null
    let currentValue: string | undefined = readCssVar(targetCssVar)
    if (!currentValue) return null

    // Follow var() chain to find palette ref (handles UIKit vars that chain through layers/tokens)
    for (let depth = 0; depth < 10 && currentValue; depth++) {
      const trimmed = currentValue.trim()

      // Handle color-mix() — extract the first var(--name) inside it and parse the var name directly
      if (trimmed.startsWith('color-mix(')) {
        const innerVarNameMatch = trimmed.match(/var\((--[^)]+)\)/)
        if (innerVarNameMatch) {
          const innerVarName = innerVarNameMatch[1]
          const innerParsed = parseBrandCssVar(innerVarName)
          if (innerParsed?.type === 'palette') {
            return `${innerParsed.paletteName}-${innerParsed.level}`
          }
          // Token ref (e.g. --recursica_tokens_colors_gray_900): resolve to hex for swatch matching
          const innerHex = readCssVarResolved(innerVarName)
          if (innerHex) return `hex:${innerHex.toLowerCase().trim()}`
        }
        break
      }

      // Parse using central brand parser
      const brandParsed = parseBrandCssVar(trimmed)
      if (brandParsed) {
        // An on-tone reference (…_on-tone) is the readable/paired colour, which the resolver
        // flattens to a raw token — NOT the parent swatch (e.g. core-alert's on-tone is white,
        // not the alert red). Resolve it to the flattened token's colour and match the first
        // palette swatch, mirroring the label, so highlight and label always agree. Never leave
        // it as a hex marker (which could land on a different equal-hex swatch than the label).
        const isOnTone = /on-tone/.test(trimmed)
        if (isOnTone) {
          const resolvedHex = readCssVarResolved(trimmed) || targetResolvedValue.resolved
          const match = resolvedHex ? findFirstPaletteMatchForHex(resolvedHex) : null
          return match ? `${match.pk}-${match.level}` : null
        }
        if (brandParsed.type === 'palette') {
          const resolvedHex = targetResolvedValue.resolved
          if (resolvedHex && /^#[0-9a-f]{6}$/i.test(resolvedHex)) {
            // Verify the swatch's generic CSS var resolves to the same hex as the actual rendered color.
            // If they differ (e.g. dark-mode component vs light-mode picker swatch), use hex matching.
            const genericSwatchVar = `--recursica_brand_palettes_${brandParsed.paletteName}_${brandParsed.level}_color_tone`
            const swatchHex = readCssVarResolved(genericSwatchVar)
            if (swatchHex && swatchHex.toLowerCase() !== resolvedHex.toLowerCase()) {
              return `hex:${resolvedHex.toLowerCase()}`
            }
          }
          return `${brandParsed.paletteName}-${brandParsed.level}`
        }
        if (brandParsed.type === 'core-color') {
          return `core-${brandParsed.path}`
        }
        // Layer-type var: the component var is pointing into a brand layer which may be
        // overridden by the theme. Stop following the default chain and use the fully
        // resolved hex so hex-matching finds the actual rendered swatch.
        if (brandParsed.type === 'layer') {
          const resolvedHex = targetResolvedValue.resolved
          if (resolvedHex && /^#[0-9a-f]{6}$/i.test(resolvedHex)) {
            return `hex:${resolvedHex.toLowerCase()}`
          }
          return null
        }
      }

      // Follow chain: extract inner var and resolve
      const innerVarName = unwrapVar(trimmed)
      if (innerVarName) {
        currentValue = readCssVar(innerVarName)
      } else {
        break
      }
    }
    return null
  }, [targetResolvedValue, targetCssVar])

  const isNoneSelected = useMemo(() => {
    if (!targetCssVar) return false
    const val = readCssVar(targetCssVar)
    return !val || val === 'transparent' || val === 'null' || val === ''
  }, [targetCssVar, refreshTrigger])

  const isSwatchSelected = (paletteCssVar: string): boolean => {
    if (!targetCssVar) return false

    // Exact match
    const currentVal = readCssVar(targetCssVar)
    if (currentVal?.trim() === `var(${paletteCssVar})`) return true

    // If the tracked selection is a core color, no palette swatch should match
    // (even if they resolve to the same hex, e.g. core-black vs neutral-1000)
    if (selectedPaletteSwatch && selectedPaletteSwatch.startsWith('core-')) return false

    // Tracking match
    if (selectedPaletteSwatch) {
      if (selectedPaletteSwatch.startsWith('hex:')) {
        // Hex-based match: inner token var was resolved to hex; compare against each swatch's resolved color
        const targetHex = selectedPaletteSwatch.slice(4)
        const paletteHex = readCssVarResolved(paletteCssVar)
        if (paletteHex && targetHex === paletteHex.toLowerCase().trim()) {
          if (firstHexMatchRef.current === null) {
            firstHexMatchRef.current = paletteCssVar
            return true
          }
          return firstHexMatchRef.current === paletteCssVar
        }
        return false
      } else {
        // Concrete palette reference — only match this exact palette+level swatch
        const swatchParsed = parseBrandCssVar(paletteCssVar)
        if (
          swatchParsed &&
          swatchParsed.type === 'palette' &&
          selectedPaletteSwatch === `${swatchParsed.paletteName}-${swatchParsed.level}`
        )
          return true
        return false
      }
    }

    // Hex match fallback — only reached when no concrete token reference was resolved
    if (targetResolvedValue?.resolved && /^#[0-9a-f]{6}$/i.test(targetResolvedValue.resolved)) {
      const directVal = targetResolvedValue.direct?.trim() || ''
      const isColorMix = directVal.includes('color-mix')
      if (!isColorMix) {
        const paletteHex = readCssVarResolved(paletteCssVar)
        if (paletteHex && paletteHex.toLowerCase() === targetResolvedValue.resolved.toLowerCase()) {
          if (firstHexMatchRef.current === null) {
            firstHexMatchRef.current = paletteCssVar
            return true
          }
          return firstHexMatchRef.current === paletteCssVar
        }
      }
    }
    return false
  }

  useEffect(() => {
    ;(window as any).openPalettePicker = (
      el: HTMLElement,
      cssVar: string,
      cssVarsArray?: string[],
      opacityCssVar?: string,
      allowNone?: boolean,
      onSelectCallback?: (cssVarName: string) => void,
    ) => {
      // Don't dispatch closeAllPickersAndPanels here - it closes panels too!
      // The picker will close itself if another picker opens since it listens to this event
      // window.dispatchEvent(new CustomEvent('closeAllPickersAndPanels'))

      setAnchor(el)
      setTargetCssVar(cssVar || null)
      setTargetCssVars(cssVarsArray && cssVarsArray.length > 0 ? cssVarsArray : [])
      setTargetOpacityCssVar(opacityCssVar || null)
      setShowOpacityDropdown(!!opacityCssVar)
      setShowNone(allowNone !== false)
      setActiveOnSelect(() => onSelectCallback || null)

      if (opacityCssVar) {
        const tokenKey = extractTokenFromCssVar(opacityCssVar)
        if (tokenKey) {
          setSelectedOpacity(tokenKey)
        } else {
          setSelectedOpacity(opacityOptions[0]?.key || '')
        }
      }

      const rect = el.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const scrollX = window.scrollX || window.pageXOffset || 0
      const scrollY = window.scrollY || window.pageYOffset || 0
      // Estimate width: label column (110) + 12 swatches (12 * 25) + padding/margins
      const estimatedWidth = 420

      let left = rect.left + scrollX
      // If the picker would go off the right edge, align its right edge with the button's right edge
      if (rect.left + estimatedWidth > viewportWidth - 20) {
        left = Math.max(16 + scrollX, rect.right + scrollX - estimatedWidth)
      }

      setPos({ top: rect.bottom + scrollY + 8, left })
    }
  }, [tokensJson, opacityOptions])

  if (!anchor) return null

  const labelCol = 110
  const swatch = 24
  const gap = 1
  const CheckIcon = iconNameToReactComponent('check')
  const isOverlay =
    targetCssVars.some((v) => v.includes('state-overlay-color')) ||
    targetCssVar?.includes('state-overlay-color')
  const pickerTitle = isOverlay ? 'Edit overlay' : 'Pick a color'

  return (
    <FloatingPalette
      anchorElement={anchor}
      title={pickerTitle}
      draggable
      className="palette-swatch-picker-overlay"
      onClose={() => {
        setAnchor(null)
        setActiveOnSelect(null)
      }}
    >
      <div
        ref={gridRef}
        onKeyDown={handleGridKeyDown}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: `var(${getGlobalCssVar('form', 'properties', 'vertical-item-gap', mode)})`,
          width: '100%',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {showOpacityDropdown && (
          <Dropdown
            label="Opacity"
            layout="side-by-side"
            items={opacityOptions.map((opt) => ({ value: opt.key, label: opt.label }))}
            value={selectedOpacity}
            onChange={(val) => {
              if (!targetOpacityCssVar) return
              setSelectedOpacity(val)
              const opacityRef = tokenOpacity(val)
              updateCssVar(targetOpacityCssVar, `var(${opacityRef})`, tokensJson)

              if (themeJson) {
                try {
                  const themeCopy = getVarsStore().getLatestThemeCopy()
                  const root: any = themeCopy?.brand ? themeCopy.brand : themeCopy
                  const modes = root?.modes || root
                  const isDark = targetOpacityCssVar.includes('-dark-')
                  const modeKey = isDark ? 'dark' : 'light'

                  if (!modes[modeKey]) modes[modeKey] = {}
                  if (!modes[modeKey].states) modes[modeKey].states = {}
                  if (!modes[modeKey].states.overlay) modes[modeKey].states.overlay = {}

                  modes[modeKey].states.overlay.opacity = {
                    $type: 'number',
                    $value: `{tokens.opacities.${val}}`,
                  }
                  getVarsStore().setThemeSilent(themeCopy)
                } catch (err) {}
              }

              window.dispatchEvent(
                new CustomEvent('cssVarsUpdated', {
                  detail: { cssVars: [targetOpacityCssVar] },
                }),
              )
            }}
            layer="layer-3"
            labelSize="small"
            zIndex={30000}
          />
        )}

        {showNone && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `${labelCol}px 1fr`,
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Label size="small">None</Label>
            <div
              onClick={(e) => {
                e.stopPropagation()
                const cssVarsToUpdate = targetCssVars.length > 0 ? targetCssVars : [targetCssVar!]
                cssVarsToUpdate.forEach((v) => updateCssVar(v, 'transparent', tokensJson))

                if (isOverlay && themeJson) {
                  try {
                    const themeCopy = getVarsStore().getLatestThemeCopy()
                    const root: any = themeCopy?.brand ? themeCopy.brand : themeCopy
                    const modes = root?.modes || root
                    const isDark = cssVarsToUpdate.some((v) => v.includes('-dark-'))
                    const modeKey = isDark ? 'dark' : 'light'
                    if (!modes[modeKey]) modes[modeKey] = {}
                    if (!modes[modeKey].states) modes[modeKey].states = {}
                    if (!modes[modeKey].states.overlay) modes[modeKey].states.overlay = {}
                    modes[modeKey].states.overlay.color = {
                      $type: 'color',
                      $value: null,
                    }
                    getVarsStore().setThemeSilent(themeCopy)
                  } catch (err) {}
                }

                setAnchor(null)
                setActiveOnSelect(null)
                onSelect?.('')
                activeOnSelect?.('')
                window.dispatchEvent(
                  new CustomEvent('cssVarsUpdated', { detail: { cssVars: cssVarsToUpdate } }),
                )
              }}
              style={{
                width: swatch,
                height: swatch,
                cursor: 'pointer',
                background: 'transparent',
                border: `1px solid ${isNoneSelected ? `var(--recursica_brand_modes_${modeLower}_palettes_core_high-contrast)` : `var(--recursica_brand_modes_${modeLower}_layers_layer-3_properties_border-color)`}`,
                position: 'relative',
                padding: isNoneSelected ? '1px' : '0',
                borderRadius: isNoneSelected ? '5px' : '0',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: isNoneSelected ? '4px' : '0',
                  position: 'relative',
                  background: `var(--recursica_brand_modes_${modeLower}_layers_layer-3_properties_surface)`,
                }}
              >
                <svg width="100%" height="100%" style={{ position: 'absolute', top: 0, left: 0 }}>
                  <line
                    x1="10%"
                    y1="90%"
                    x2="90%"
                    y2="10%"
                    stroke={`var(--recursica_brand_modes_${modeLower}_palettes_neutral_500_color_tone)`}
                    strokeWidth="1.5"
                  />
                </svg>
                {isNoneSelected && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                    }}
                  >
                    {CheckIcon ? (
                      <CheckIcon
                        size={12}
                        weight="bold"
                        style={{
                          color: `var(--recursica_brand_modes_${modeLower}_palettes_core_high-contrast)`,
                        }}
                      />
                    ) : (
                      '✓'
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Core colors row */}
        {(() => {
          const coreColorNames = [
            'high-contrast',
            'low-contrast',
            'interactive',
            'alert',
            'success',
            'warning',
          ]
          const coreSwatches: {
            key: string
            label: string
            cssVar: string
            onToneCssVar: string
          }[] = []

          try {
            const root: any = (themeJson as any)?.brand ? (themeJson as any).brand : themeJson
            const modes = root?.modes || root
            const coreColors: any = modes?.[modeLower]?.palettes?.['core-colors'] || {}

            coreColorNames.forEach((name) => {
              if (coreColors[name] && coreColors[name].tone) {
                const cssVar = `--recursica_brand_modes_${modeLower}_palettes_core-colors_${name}_tone`
                const onToneCssVar = `--recursica_brand_modes_${modeLower}_palettes_core-colors_${name}_on-tone`
                coreSwatches.push({
                  key: name,
                  label: name.charAt(0).toUpperCase() + name.slice(1),
                  cssVar,
                  onToneCssVar,
                })
              }
            })
          } catch {}

          if (coreSwatches.length === 0) return null

          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `${labelCol}px 1fr`,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Label size="small">Core</Label>
              <div style={{ display: 'flex', flexWrap: 'nowrap', gap }}>
                {coreSwatches.map((s) => {
                  const isCoreSelected = (() => {
                    if (!targetCssVar) return false
                    const currentVal = readCssVar(targetCssVar)
                    if (currentVal?.trim() === `var(${s.cssVar})`) return true
                    if (selectedPaletteSwatch) {
                      if (selectedPaletteSwatch === `core-${s.key}_tone`) return true
                      // Concrete palette reference — do not also match core by hex
                      if (!selectedPaletteSwatch.startsWith('hex:')) return false
                      // hex: reference — compare resolved hex
                      const targetHex = selectedPaletteSwatch.slice(4)
                      const swatchHex = readCssVarResolved(s.cssVar)
                      if (swatchHex && targetHex === swatchHex.toLowerCase().trim()) {
                        if (firstHexMatchRef.current === null) {
                          firstHexMatchRef.current = s.cssVar
                          return true
                        }
                        return firstHexMatchRef.current === s.cssVar
                      }
                      return false
                    }
                    if (
                      targetResolvedValue?.resolved &&
                      /^#[0-9a-f]{6}$/i.test(targetResolvedValue.resolved)
                    ) {
                      const directVal = targetResolvedValue.direct?.trim() || ''
                      if (!directVal.includes('color-mix')) {
                        const swatchHex = readCssVarResolved(s.cssVar)
                        if (
                          swatchHex &&
                          swatchHex.toLowerCase() === targetResolvedValue.resolved.toLowerCase()
                        ) {
                          if (firstHexMatchRef.current === null) {
                            firstHexMatchRef.current = s.cssVar
                            return true
                          }
                          return firstHexMatchRef.current === s.cssVar
                        }
                      }
                    }
                    return false
                  })()

                  return (
                    <div
                      key={s.key}
                      title={s.label}
                      className="palette-swatch"
                      tabIndex={-1}
                      role="button"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          e.currentTarget.click()
                        }
                      }}
                      onClick={() => {
                        const cssVarsToUpdate =
                          targetCssVars.length > 0 ? targetCssVars : [targetCssVar!]
                        const paletteVarRef = `var(${s.cssVar})`
                        cssVarsToUpdate.forEach((v) =>
                          updateCssVar(v, paletteVarRef, tokensJson, false, true),
                        )

                        if (isOverlay && themeJson) {
                          try {
                            const themeCopy = getVarsStore().getLatestThemeCopy()
                            const root: any = themeCopy?.brand ? themeCopy.brand : themeCopy
                            const modes = root?.modes || root
                            const isDark = cssVarsToUpdate.some((v) => v.includes('-dark-'))
                            const modeKey = isDark ? 'dark' : 'light'
                            if (!modes[modeKey]) modes[modeKey] = {}
                            if (!modes[modeKey].states) modes[modeKey].states = {}
                            if (!modes[modeKey].states.overlay) modes[modeKey].states.overlay = {}
                            modes[modeKey].states.overlay.color = {
                              $type: 'color',
                              $value: `{brand.modes.${modeKey}.palettes.core-colors.${s.key}.tone}`,
                            }
                            getVarsStore().setThemeSilent(themeCopy)
                          } catch {}
                        }

                        onSelect?.(s.cssVar)
                        activeOnSelect?.(s.cssVar)
                        setRefreshTrigger((prev) => prev + 1)
                        setAnchor(null)
                        setActiveOnSelect(null)
                        window.dispatchEvent(
                          new CustomEvent('cssVarsUpdated', {
                            detail: { cssVars: cssVarsToUpdate },
                          }),
                        )
                      }}
                      style={{
                        position: 'relative',
                        width: swatch,
                        height: swatch,
                        cursor: 'pointer',
                        background: `var(${s.cssVar})`,
                        border: `1px solid ${isCoreSelected ? `var(--recursica_brand_modes_${modeLower}_palettes_core_high-contrast)` : `var(--recursica_brand_modes_${modeLower}_layers_layer-3_properties_border-color)`}`,
                        padding: isCoreSelected ? '1px' : '0',
                        borderRadius: isCoreSelected ? '5px' : '0',
                        boxSizing: 'border-box',
                      }}
                    >
                      {isCoreSelected && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            display: 'flex',
                          }}
                        >
                          {CheckIcon ? (
                            <CheckIcon
                              size={12}
                              weight="bold"
                              style={{ color: `var(${s.onToneCssVar})` }}
                            />
                          ) : (
                            '✓'
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()}

        {paletteKeys.map((pk) => {
          const swatches: { key: string; label: string; cssVar: string }[] = []
          try {
            const root: any = (themeJson as any)?.brand ? (themeJson as any).brand : themeJson
            const modes = root?.modes || root
            const pal: any =
              modes?.[modeLower]?.palettes?.[pk] || modes?.[modeLower]?.palette?.[pk] || {}

            // Get keys and sort them: 1000 on the left to 000 on the right
            const keys = Object.keys(pal).filter((k) => /^\d+$/.test(k))
            keys.sort((a, b) => {
              const aNum = parseInt(a)
              const bNum = parseInt(b)
              if (!isNaN(aNum) && !isNaN(bNum)) {
                return bNum - aNum // Descending: 1000, 900, ..., 000
              }
              return b.localeCompare(a)
            })

            keys.forEach((sk) => {
              const label = sk.charAt(0).toUpperCase() + sk.slice(1).replace(/-/g, ' ')
              const cssVar = buildPaletteCssVar(pk, sk)
              swatches.push({ key: sk, label, cssVar })
            })
          } catch {}

          if (swatches.length === 0) return null

          let displayName = pk.replace(/-/g, ' ')
          if (pk === 'neutral') {
            displayName = 'Neutral'
          } else if (pk.startsWith('palette-')) {
            displayName = pk.replace(/^palette-/, 'Palette ')
          }

          return (
            <div
              key={pk}
              style={{
                display: 'grid',
                gridTemplateColumns: `${labelCol}px 1fr`,
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Label size="small" style={{ textTransform: 'capitalize' }}>
                {displayName}
              </Label>
              <div style={{ display: 'flex', flexWrap: 'nowrap', gap }}>
                {swatches.map((s) => {
                  const isSelected = isSwatchSelected(s.cssVar)
                  const baseVarName = s.cssVar.replace(/_tone$/, '')
                  const onToneCssVar = `${baseVarName}_on-tone`

                  return (
                    <div
                      key={s.key}
                      title={s.label}
                      className="palette-swatch"
                      tabIndex={-1}
                      role="button"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          e.currentTarget.click()
                        }
                      }}
                      onClick={() => {
                        const cssVarsToUpdate =
                          targetCssVars.length > 0 ? targetCssVars : [targetCssVar!]
                        const paletteVarRef = `var(${s.cssVar})`

                        // Update CSS variables for immediate visual feedback
                        cssVarsToUpdate.forEach((v) =>
                          updateCssVar(v, paletteVarRef, tokensJson, false, true),
                        )

                        if (isOverlay && themeJson) {
                          try {
                            const themeCopy = getVarsStore().getLatestThemeCopy()
                            const root: any = themeCopy?.brand ? themeCopy.brand : themeCopy
                            const modes = root?.modes || root
                            const isDark = cssVarsToUpdate.some((v) => v.includes('-dark-'))
                            const modeKey = isDark ? 'dark' : 'light'
                            if (!modes[modeKey]) modes[modeKey] = {}
                            if (!modes[modeKey].states) modes[modeKey].states = {}
                            if (!modes[modeKey].states.overlay) modes[modeKey].states.overlay = {}
                            modes[modeKey].states.overlay.color = {
                              $type: 'color',
                              $value: `{brand.modes.${modeKey}.palettes.${pk}.${s.key}.tone}`,
                            }
                            getVarsStore().setThemeSilent(themeCopy)
                          } catch (err) {}
                        }

                        onSelect?.(s.cssVar)
                        activeOnSelect?.(s.cssVar)
                        setRefreshTrigger((prev) => prev + 1)
                        setAnchor(null)
                        setActiveOnSelect(null)
                        window.dispatchEvent(
                          new CustomEvent('cssVarsUpdated', {
                            detail: { cssVars: cssVarsToUpdate },
                          }),
                        )
                      }}
                      style={{
                        position: 'relative',
                        width: swatch,
                        height: swatch,
                        cursor: 'pointer',
                        background: `var(${s.cssVar})`,
                        border: `1px solid ${isSelected ? `var(--recursica_brand_modes_${modeLower}_palettes_core_high-contrast)` : `var(--recursica_brand_modes_${modeLower}_layers_layer-3_properties_border-color)`}`,
                        padding: isSelected ? '1px' : '0',
                        borderRadius: isSelected ? '5px' : '0',
                        boxSizing: 'border-box',
                      }}
                    >
                      {isSelected && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            display: 'flex',
                          }}
                        >
                          {CheckIcon ? (
                            <CheckIcon
                              size={12}
                              weight="bold"
                              style={{ color: `var(${onToneCssVar})` }}
                            />
                          ) : (
                            '✓'
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </FloatingPalette>
  )
}
