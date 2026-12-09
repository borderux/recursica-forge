import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useVars } from '../vars/VarsContext'
import { useThemeMode } from '../theme/ThemeModeContext'
import { readCssVar, readCssVarResolved, readCssVarNumber } from '../../core/css/readCssVar'
import { contrastRatio, hexToRgb, blendHexWithOpacity } from '../theme/contrastUtil'
import { resolveCssVarToHex } from '../../core/compliance/layerColorStepping'
import { buildTokenIndex } from '../../core/resolvers/tokens'
import { getVarsStore } from '../../core/store/varsStore'
import { iconNameToReactComponent } from '../components/iconUtils'
import brandDefault from '../../../recursica_brand.json'
import { Button } from '../../components/adapters/Button'
import { ResetButton } from '../../components/shared/ResetButton'
import { Tooltip } from '../../components/adapters/Tooltip'
import {
  layerProperty,
  layerText,
  paletteCore,
  state,
  textEmphasis,
} from '../../core/css/cssVarBuilder'
import { useCompliance } from '../../core/compliance/ComplianceContext'
import { SuggestTonesModal } from '../compliance/SuggestTonesModal'
import { applySuggestTone } from '../../core/compliance/applySuggestTone'

// Helper to get border color for swatches based on color type
function getSwatchBorderColor(colorName: string, modeLower: string): string {
  if (colorName === 'high-contrast') {
    return `var(${paletteCore(modeLower, 'high-contrast')})`
  }
  if (colorName === 'low-contrast') {
    return `var(${layerProperty(modeLower, 1, 'border-color')})`
  }
  return `var(${layerProperty(modeLower, 1, 'border-color')})`
}

// Component for High/Low emphasis cells
function EmphasisCell({
  toneCssVar,
  onToneCssVar,
  emphasisCssVar,
  pickerCssVar,
  colorName,
  modeLower,
}: {
  toneCssVar: string
  onToneCssVar: string
  emphasisCssVar: string
  pickerCssVar: string
  colorName: string
  modeLower: string
}) {
  const { tokens: tokensJson } = useVars()
  const { mode } = useThemeMode()
  const [refreshKey, setRefreshKey] = useState(0)
  const cellRef = useRef<HTMLDivElement>(null)
  const AA = 4.5

  // Listen for CSS var changes to trigger re-render
  useEffect(() => {
    const handleVarsChanged = () => {
      setRefreshKey((k) => k + 1)
    }

    window.addEventListener('paletteVarsChanged', handleVarsChanged)
    window.addEventListener('recheckCoreColorInteractiveOnTones', handleVarsChanged)
    window.addEventListener('recheckAllPaletteOnTones', handleVarsChanged)
    return () => {
      window.removeEventListener('paletteVarsChanged', handleVarsChanged)
      window.removeEventListener('recheckCoreColorInteractiveOnTones', handleVarsChanged)
      window.removeEventListener('recheckAllPaletteOnTones', handleVarsChanged)
    }
  }, [])

  // Check AA compliance with opacity consideration
  const aaStatus = useMemo(() => {
    if (!tokensJson) return null

    const toneValue = readCssVar(toneCssVar)
    const onToneValue = readCssVar(onToneCssVar)

    if (!toneValue || !onToneValue) return null

    const tokenIndex = buildTokenIndex(tokensJson)
    const toneHex = resolveCssVarToHex(toneValue, tokenIndex)
    const onToneHex = resolveCssVarToHex(onToneValue, tokenIndex)

    if (!toneHex || !onToneHex) return null

    // Get emphasis opacity using readCssVarNumber (resolves var() references via computed style)
    const opacity = readCssVarNumber(emphasisCssVar, 1)

    // Blend on-tone color over tone color with opacity
    const onToneBlended = blendHexWithOpacity(onToneHex, toneHex, opacity) ?? onToneHex
    const currentRatio = contrastRatio(toneHex, onToneBlended)
    const passesAA = currentRatio >= AA

    // Check if black and white pass AA with opacity
    const black = '#000000'
    const white = '#ffffff'
    const blackBlended = blendHexWithOpacity(black, toneHex, opacity) ?? black
    const whiteBlended = blendHexWithOpacity(white, toneHex, opacity) ?? white
    const blackContrast = contrastRatio(toneHex, blackBlended)
    const whiteContrast = contrastRatio(toneHex, whiteBlended)
    const blackPasses = blackContrast >= AA
    const whitePasses = whiteContrast >= AA

    return {
      passesAA,
      blackPasses,
      whitePasses,
      currentRatio,
      toneHex,
      onToneHex,
      opacity,
    }
  }, [toneCssVar, onToneCssVar, emphasisCssVar, tokensJson, refreshKey, mode])

  const showAAWarning = aaStatus ? !aaStatus.passesAA : false
  const WarningIcon = iconNameToReactComponent('warning')

  const { issues } = useCompliance()
  const [suggestOpen, setSuggestOpen] = useState(false)

  // Same matching as PaletteGridCell: prefer the low-emphasis issue, since its lower
  // opacity is the harder constraint, and fall back to any issue for this pair.
  const matchingIssue = useMemo(() => {
    const byLow = issues.find(
      (i) =>
        (i.suggestion?.targetCssVar === onToneCssVar || i.toneCssVar === toneCssVar) &&
        i.emphasis === 'low',
    )
    return (
      byLow ??
      issues.find(
        (i) => i.suggestion?.targetCssVar === onToneCssVar || i.toneCssVar === toneCssVar,
      ) ??
      null
    )
  }, [issues, onToneCssVar, toneCssVar])

  const tooltipLabel = aaStatus
    ? `AA Compliance Issue: Both black and white don't pass contrast (≥4.5:1). Current: ${aaStatus.currentRatio.toFixed(2)}:1${matchingIssue ? '. Click to view suggestions.' : ''}`
    : 'AA Compliance Issue'

  return (
    <div
      ref={cellRef}
      className="palette-box"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {showAAWarning ? (
        <Tooltip label={tooltipLabel} withinPortal>
          <div
            className="palette-warning"
            role={matchingIssue ? 'button' : undefined}
            tabIndex={matchingIssue ? 0 : undefined}
            onClick={
              matchingIssue
                ? (e) => {
                    e.stopPropagation()
                    setSuggestOpen(true)
                  }
                : undefined
            }
            onKeyDown={
              matchingIssue
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSuggestOpen(true)
                    }
                  }
                : undefined
            }
            style={{
              color: `var(${onToneCssVar})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              opacity: `var(${emphasisCssVar})`,
              cursor: matchingIssue ? 'pointer' : undefined,
            }}
          >
            {WarningIcon && (
              <WarningIcon
                style={{
                  width: 'var(--recursica_brand_dimensions_icons_default)',
                  height: 'var(--recursica_brand_dimensions_icons_default)',
                }}
              />
            )}
          </div>
        </Tooltip>
      ) : (
        <div
          className="palette-dot"
          style={{
            backgroundColor: `var(${onToneCssVar})`,
            opacity: `var(${emphasisCssVar})`,
            width: '12px',
            height: '12px',
            borderRadius: '50%',
          }}
        />
      )}

      {/* Stop-propagation wrapper keeps portal clicks from bubbling back to the cell
          and immediately reopening the modal (mirrors PaletteGridCell). */}
      <div onClick={(e) => e.stopPropagation()}>
        {matchingIssue && suggestOpen && (
          <SuggestTonesModal
            issue={matchingIssue}
            isOpen
            onClose={() => setSuggestOpen(false)}
            onApply={(iss, newHex, family, level, onToneColor) => {
              applySuggestTone(iss, newHex, family, level, onToneColor)
              setSuggestOpen(false)
            }}
          />
        )}
      </div>
    </div>
  )
}

// Component for Interactive row cells
function InteractiveCell({
  toneCssVar,
  interactiveCssVar,
  pickerCssVar,
  colorName,
  modeLower,
}: {
  toneCssVar: string
  interactiveCssVar: string
  pickerCssVar: string
  colorName: string
  modeLower: string
}) {
  const { tokens: tokensJson } = useVars()
  const { mode: themeMode } = useThemeMode()
  const [refreshKey, setRefreshKey] = useState(0)
  const cellRef = useRef<HTMLDivElement>(null)
  const AA = 4.5

  // Listen for CSS var changes to trigger re-render
  useEffect(() => {
    const handleVarsChanged = () => {
      setRefreshKey((k) => k + 1)
    }

    window.addEventListener('paletteVarsChanged', handleVarsChanged)
    window.addEventListener('recheckCoreColorInteractiveOnTones', handleVarsChanged)
    return () => {
      window.removeEventListener('paletteVarsChanged', handleVarsChanged)
      window.removeEventListener('recheckCoreColorInteractiveOnTones', handleVarsChanged)
    }
  }, [])

  // Check AA compliance
  const aaStatus = useMemo(() => {
    if (!tokensJson) return null

    const toneValue = readCssVar(toneCssVar)
    const interactiveValue = readCssVar(interactiveCssVar)

    if (!toneValue || !interactiveValue) return null

    const tokenIndex = buildTokenIndex(tokensJson)
    const toneHex = resolveCssVarToHex(toneValue, tokenIndex)
    const interactiveHex = resolveCssVarToHex(interactiveValue, tokenIndex)

    if (!toneHex || !interactiveHex) return null

    const currentRatio = contrastRatio(toneHex, interactiveHex)
    const passesAA = currentRatio >= AA

    return {
      passesAA,
      currentRatio,
      toneHex,
      interactiveHex,
    }
  }, [toneCssVar, interactiveCssVar, tokensJson, refreshKey])

  const showAAWarning = aaStatus ? !aaStatus.passesAA : false
  const WarningIcon = iconNameToReactComponent('warning')

  const { issues } = useCompliance()
  const [suggestOpen, setSuggestOpen] = useState(false)

  const matchingIssue = useMemo(
    () =>
      issues.find(
        (i) => i.suggestion?.targetCssVar === interactiveCssVar || i.toneCssVar === toneCssVar,
      ) ?? null,
    [issues, interactiveCssVar, toneCssVar],
  )

  const tooltipLabel = aaStatus
    ? `AA Compliance Issue: Interactive color contrast ratio ${aaStatus.currentRatio.toFixed(2)}:1 < 4.5:1${matchingIssue ? '. Click to view suggestions.' : ''}`
    : 'AA Compliance Issue'

  return (
    <div
      ref={cellRef}
      className="palette-box"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {showAAWarning ? (
        <Tooltip label={tooltipLabel} withinPortal>
          <div
            className="palette-warning"
            role={matchingIssue ? 'button' : undefined}
            tabIndex={matchingIssue ? 0 : undefined}
            onClick={
              matchingIssue
                ? (e) => {
                    e.stopPropagation()
                    setSuggestOpen(true)
                  }
                : undefined
            }
            onKeyDown={
              matchingIssue
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSuggestOpen(true)
                    }
                  }
                : undefined
            }
            style={{
              color: `var(${interactiveCssVar})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              cursor: matchingIssue ? 'pointer' : undefined,
            }}
          >
            {WarningIcon && (
              <WarningIcon
                style={{
                  width: 'var(--recursica_brand_dimensions_icons_default)',
                  height: 'var(--recursica_brand_dimensions_icons_default)',
                }}
              />
            )}
          </div>
        </Tooltip>
      ) : (
        <div
          className="palette-dot"
          style={{
            backgroundColor: `var(${interactiveCssVar})`,
            width: '12px',
            height: '12px',
            borderRadius: '50%',
          }}
        />
      )}

      <div onClick={(e) => e.stopPropagation()}>
        {matchingIssue && suggestOpen && (
          <SuggestTonesModal
            issue={matchingIssue}
            isOpen
            onClose={() => setSuggestOpen(false)}
            onApply={(iss, newHex, family, level, onToneColor) => {
              applySuggestTone(iss, newHex, family, level, onToneColor)
              setSuggestOpen(false)
            }}
          />
        )}
      </div>
    </div>
  )
}

export default function BaseColorsGrid() {
  const { mode } = useThemeMode()
  const modeLower = mode.toLowerCase()
  const [refreshKey, setRefreshKey] = useState(0)
  const { theme: themeJson, setTheme } = useVars()

  // Listen for CSS var changes to trigger re-render
  useEffect(() => {
    const handleVarsChanged = () => {
      setRefreshKey((k) => k + 1)
    }

    window.addEventListener('paletteVarsChanged', handleVarsChanged)
    window.addEventListener('recheckCoreColorInteractiveOnTones', handleVarsChanged)
    window.addEventListener('recheckAllPaletteOnTones', handleVarsChanged)
    window.addEventListener('cssVarsUpdated', handleVarsChanged)
    return () => {
      window.removeEventListener('paletteVarsChanged', handleVarsChanged)
      window.removeEventListener('recheckCoreColorInteractiveOnTones', handleVarsChanged)
      window.removeEventListener('recheckAllPaletteOnTones', handleVarsChanged)
      window.removeEventListener('cssVarsUpdated', handleVarsChanged)
    }
  }, [])

  const handleResetAll = () => {
    if (!themeJson || !setTheme) return

    // Get default values from recursica_brand.json
    const root: any = (brandDefault as any)?.brand ? (brandDefault as any).brand : brandDefault
    const modes = root?.modes || root
    // core-colors are direct children (not under $value)
    const defaultCoreColors = modes?.[modeLower]?.palettes?.['core-colors']

    if (!defaultCoreColors) return

    // Create a copy of the current theme
    const themeCopy = getVarsStore().getLatestThemeCopy()
    const themeRoot: any = themeCopy?.brand ? themeCopy.brand : themeCopy
    const currentThemes = themeRoot?.modes || themeRoot

    // Ensure structure exists
    if (!currentThemes[modeLower]) currentThemes[modeLower] = {}
    if (!currentThemes[modeLower].palettes) currentThemes[modeLower].palettes = {}
    if (!currentThemes[modeLower].palettes['core-colors'])
      currentThemes[modeLower].palettes['core-colors'] = {}

    const currentCoreColors = currentThemes[modeLower].palettes['core-colors']

    // Reset each core color's tone and on-tone to original values
    const coreColorNames = ['high-contrast', 'low-contrast', 'alert', 'warning', 'success']
    coreColorNames.forEach((colorName) => {
      const defaultColor = defaultCoreColors[colorName]
      if (!defaultColor) return

      // Ensure structure exists
      if (!currentCoreColors[colorName]) currentCoreColors[colorName] = {}

      // Reset tone
      if (defaultColor.tone?.$value) {
        currentCoreColors[colorName].tone = {
          $type: 'color',
          $value: defaultColor.tone.$value,
        }
      }

      // Reset on-tone
      if (defaultColor['on-tone']?.$value) {
        currentCoreColors[colorName]['on-tone'] = {
          $type: 'color',
          $value: defaultColor['on-tone'].$value,
        }
      }

      // Reset interactive (the per-color dot shown in the Interactive row of the grid)
      if (defaultColor.interactive?.$value) {
        currentCoreColors[colorName].interactive = {
          $type: 'color',
          $value: defaultColor.interactive.$value,
        }
      } else {
        delete currentCoreColors[colorName].interactive
      }
    })

    // Reset interactive colors (flat structure)
    const defaultInteractive = defaultCoreColors.interactive
    if (defaultInteractive) {
      if (!currentCoreColors.interactive) currentCoreColors.interactive = {}

      // Reset tone and on-tone (flat structure)
      if (defaultInteractive.tone?.$value) {
        currentCoreColors.interactive.tone = {
          $type: 'color',
          $value: defaultInteractive.tone.$value,
        }
      }
      if (defaultInteractive['on-tone']?.$value) {
        currentCoreColors.interactive['on-tone'] = {
          $type: 'color',
          $value: defaultInteractive['on-tone'].$value,
        }
      }
    }

    // Update theme
    setTheme(themeCopy)

    // Trigger recomputation to update CSS variables
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('paletteVarsChanged', {}))
      window.dispatchEvent(new CustomEvent('recheckCoreColorInteractiveOnTones', {}))
      window.dispatchEvent(new CustomEvent('recheckAllPaletteOnTones', {}))
      window.dispatchEvent(new CustomEvent('cssVarsUpdated', {}))
    }, 100)
  }

  const baseColors = [
    'high-contrast',
    'low-contrast',
    'alert',
    'warning',
    'success',
    'interactive',
  ] as const
  const rows = [
    { key: 'high', label: 'High emphasis', emphasisVar: textEmphasis(modeLower, 'high') },
    { key: 'low', label: 'Low emphasis', emphasisVar: textEmphasis(modeLower, 'low') },
    { key: 'interactive', label: 'Interactive', emphasisVar: null },
  ] as const

  // Mode-aware display label for high-contrast and low-contrast
  const colorColumnLabel = (colorName: string): string => {
    if (colorName === 'high-contrast')
      return mode === 'light' ? 'High contrast (Black)' : 'High contrast (White)'
    if (colorName === 'low-contrast')
      return mode === 'light' ? 'Low contrast (White)' : 'Low contrast (Black)'
    return colorName.charAt(0).toUpperCase() + colorName.slice(1)
  }

  const ResetIcon = iconNameToReactComponent('arrow-path')

  if (!ResetIcon) return null

  return (
    <div
      style={{
        backgroundColor: `var(${layerProperty(modeLower, 1, 'surface')})`,
        border: `1px solid var(${layerProperty(modeLower, 1, 'border-color')})`,
        borderRadius: 'var(--recursica_brand_dimensions_border-radii_lg)',
        padding: `var(${layerProperty(modeLower, 1, 'padding')})`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--recursica_brand_dimensions_general_md)',
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: 'var(--recursica_brand_typography_h2-font-family)',
            fontSize: 'var(--recursica_brand_typography_h2-font-size)',
            fontWeight: 'var(--recursica_brand_typography_h2-font-weight)',
            letterSpacing: 'var(--recursica_brand_typography_h2-font-letter-spacing)',
            lineHeight: 'var(--recursica_brand_typography_h2-line-height)',
            color: `var(${layerText(modeLower, 1, 'color')})`,
          }}
        >
          Base colors
        </h2>
        <ResetButton onReset={() => handleResetAll()} layer="layer-1" />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `auto repeat(6, 1fr)`,
          gridTemplateRows: `auto repeat(${rows.length}, auto)`,
          rowGap: 0,
          columnGap: 'var(--recursica_brand_dimensions_gutters_horizontal)',
        }}
      >
        {/* Header row */}
        <div style={{ gridRow: 1, gridColumn: 1 }}></div>
        {baseColors.map((color, colIndex) => (
          <div
            key={color}
            style={{
              gridRow: 1,
              gridColumn: colIndex + 2,
              textAlign: 'center',
              fontFamily: 'var(--recursica_brand_typography_body-font-family)',
              fontSize: 'var(--recursica_brand_typography_body-font-size)',
              fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
              color: `var(${layerText(modeLower, 1, 'color')})`,

              padding: 'var(--recursica_brand_dimensions_general_sm)',
            }}
          >
            {colorColumnLabel(color)}
          </div>
        ))}

        {/* Row labels - stacked vertically */}
        {rows.map((row, rowIndex) => (
          <div
            key={row.key}
            style={{
              gridRow: rowIndex + 2,
              gridColumn: 1,
              display: 'flex',
              alignItems: 'center',
              fontFamily: 'var(--recursica_brand_typography_body-font-family)',
              fontSize: 'var(--recursica_brand_typography_body-font-size)',
              fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
              color: `var(${layerText(modeLower, 1, 'color')})`,
              padding: 'var(--recursica_brand_dimensions_general_sm)',
              whiteSpace: 'nowrap',
            }}
          >
            {row.label}
          </div>
        ))}

        {/* Column wrappers - each column contains all three cells and spans all data rows */}
        {baseColors.map((color, colIndex) => {
          // Determine the tone CSS var for this column (used as background)
          const columnToneCssVar =
            color === 'interactive'
              ? paletteCore(modeLower, 'interactive', 'tone')
              : paletteCore(modeLower, color, 'tone')

          return (
            <div
              key={`${color}-${refreshKey}`}
              onClick={(e) => {
                // Open scale picker for the base color tone
                if ((window as any).openPicker) {
                  ;(window as any).openPicker(e.currentTarget, columnToneCssVar)
                }
              }}
              style={{
                gridRow: `2 / ${2 + rows.length}`, // Span all data rows (rows 2, 3, 4)
                gridColumn: colIndex + 2, // Column index + 2 (skip label column, account for 1-based grid)
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-evenly',
                backgroundColor: `var(${columnToneCssVar})`,
                border: `1px solid var(${layerProperty(modeLower, 1, 'border-color')})`,

                borderRadius: 'var(--recursica_brand_dimensions_border-radii_default)',
                overflow: 'hidden',
                cursor: 'pointer',
              }}
            >
              {rows.map((row) => {
                if (row.key === 'interactive' && color === 'interactive') {
                  // NA case - use disabled on-tone (on-tone color with disabled opacity)
                  const onToneCssVar = paletteCore(modeLower, 'interactive', 'on-tone')
                  const disabledOpacityVar = state(modeLower, 'disabled')
                  return (
                    <div
                      key={`${row.key}-${color}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span
                        style={{
                          color: `var(${onToneCssVar})`,
                          opacity: `var(${disabledOpacityVar}, 0.5)`,
                          fontSize: '12px',
                          fontWeight: 500,
                        }}
                      >
                        NA
                      </span>
                    </div>
                  )
                }

                if (row.key === 'interactive') {
                  return (
                    <div key={`${row.key}-${color}`}>
                      {color === 'interactive' ? (
                        <InteractiveCell
                          toneCssVar={paletteCore(modeLower, color, 'tone')}
                          interactiveCssVar={paletteCore(modeLower, color, 'on-tone')}
                          pickerCssVar={paletteCore(modeLower, color, 'tone')}
                          colorName={color}
                          modeLower={modeLower}
                        />
                      ) : (
                        <InteractiveCell
                          toneCssVar={paletteCore(modeLower, color, 'tone')}
                          interactiveCssVar={paletteCore(modeLower, color, 'interactive')}
                          pickerCssVar={paletteCore(modeLower, color, 'tone')}
                          colorName={color}
                          modeLower={modeLower}
                        />
                      )}
                    </div>
                  )
                }

                // Handle interactive color specially - it uses tone and on-tone directly
                const toneCssVar =
                  color === 'interactive'
                    ? paletteCore(modeLower, 'interactive', 'tone')
                    : paletteCore(modeLower, color, 'tone')
                const onToneCssVar =
                  color === 'interactive'
                    ? paletteCore(modeLower, 'interactive', 'on-tone')
                    : paletteCore(modeLower, color, 'on-tone')
                const pickerCssVar =
                  color === 'interactive'
                    ? paletteCore(modeLower, 'interactive', 'tone')
                    : paletteCore(modeLower, color, 'tone')

                return (
                  <div key={`${row.key}-${color}`}>
                    <EmphasisCell
                      toneCssVar={toneCssVar}
                      onToneCssVar={onToneCssVar}
                      emphasisCssVar={row.emphasisVar!}
                      pickerCssVar={pickerCssVar}
                      colorName={color}
                      modeLower={modeLower}
                    />
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
