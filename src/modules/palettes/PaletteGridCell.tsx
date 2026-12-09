import { useState, useMemo, useEffect, useRef } from 'react'
import { readCssVar, readCssVarNumber, readCssVarResolved } from '../../core/css/readCssVar'
import { contrastRatio, hexToRgb, blendHexWithOpacity } from '../theme/contrastUtil'
import { resolveCssVarToHex } from '../../core/compliance/layerColorStepping'
import { buildTokenIndex } from '../../core/resolvers/tokens'
import { getAllFamilyNames, setFamilyNameByAlias } from '../../core/utils/familyNames'
import { getVarsStore } from '../../core/store/varsStore'
import type { JsonLike } from '../../core/resolvers/tokens'
import { updateCssVar } from '../../core/css/updateCssVar'
import { useVars } from '../vars/VarsContext'
import { readOverrides } from '../theme/tokenOverrides'
import { useThemeMode } from '../theme/ThemeModeContext'
import { iconNameToReactComponent } from '../components/iconUtils'
import { Chip } from '../../components/adapters/Chip'
import { getLayerElevationBoxShadow } from '../../components/utils/brandCssVars'
import {
  genericLayerProperty,
  genericLayerText,
  paletteCore,
  extractColorToken,
} from '../../core/css/cssVarBuilder'
import { useCompliance } from '../../core/compliance/ComplianceContext'
import { SuggestTonesModal } from '../compliance/SuggestTonesModal'
import { applySuggestTone } from '../../core/compliance/applySuggestTone'

// Helper to extract token name from CSS variable value
function extractTokenNameFromCssVar(cssVarValue: string | undefined): string | null {
  if (!cssVarValue) return null
  const parsed = extractColorToken(cssVarValue)
  if (!parsed) return null
  return `color/${parsed.family}/${parsed.level}`
}

export type PaletteEmphasisCellProps = {
  toneCssVar: string
  onToneCssVar: string
  emphasisCssVar: string
  isPrimary: boolean
  headerLevels: string[]
  onMouseEnter: () => void
  onMouseLeave: () => void
  onClick: () => void
  paletteKey?: string
  level?: string
  tokens?: JsonLike
  emphasisType?: 'high' | 'low'
  isFirst?: boolean
  isLast?: boolean
}

export function PaletteEmphasisCell({
  toneCssVar,
  onToneCssVar,
  emphasisCssVar,
  isPrimary,
  headerLevels,
  onMouseEnter,
  onMouseLeave,
  onClick,
  paletteKey,
  level,
  tokens,
  emphasisType,
  isFirst,
  isLast,
}: PaletteEmphasisCellProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [updateTrigger, setUpdateTrigger] = useState(0)
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [familyNames, setFamilyNames] = useState<Record<string, string>>({})
  const cellRef = useRef<HTMLTableCellElement>(null)
  const { updateToken, theme } = useVars()
  const { mode } = useThemeMode()
  const layer1Elevation = getLayerElevationBoxShadow(mode, 'layer-1')
  const AA = 4.5
  const { issues } = useCompliance()

  // Load family names from CSS vars
  useEffect(() => {
    try {
      const names = getAllFamilyNames()
      if (Object.keys(names).length > 0) setFamilyNames(names)
    } catch {}
    const onNames = (ev: Event) => {
      try {
        const detail: any = (ev as CustomEvent).detail
        if (detail && typeof detail === 'object') {
          setFamilyNames(detail)
          return
        }
        setFamilyNames(getAllFamilyNames())
      } catch {
        setFamilyNames({})
      }
    }
    window.addEventListener('familyNamesChanged', onNames as any)
    return () => window.removeEventListener('familyNamesChanged', onNames as any)
  }, [])

  // Listen for palette variable changes to force re-render
  useEffect(() => {
    const handler = () => {
      setUpdateTrigger((prev) => prev + 1)
    }
    window.addEventListener('paletteVarsChanged', handler as any)
    window.addEventListener('recheckAllPaletteOnTones', handler as any)
    return () => {
      window.removeEventListener('paletteVarsChanged', handler as any)
      window.removeEventListener('recheckAllPaletteOnTones', handler as any)
    }
  }, [])

  // Check AA compliance with opacity consideration
  // Check both high and low emphasis to determine if tone fails AA for either
  const aaStatus = useMemo(() => {
    if (!tokens || !paletteKey || !level) return null

    const toneValue = readCssVar(toneCssVar)
    const onToneValue = readCssVar(onToneCssVar)
    const emphasisValue = readCssVar(emphasisCssVar)

    if (!toneValue || !onToneValue) return null

    const tokenIndex = buildTokenIndex(tokens)
    const toneHex = resolveCssVarToHex(toneValue, tokenIndex)
    const onToneHex = resolveCssVarToHex(onToneValue, tokenIndex)

    if (!toneHex || !onToneHex) return null

    // Get emphasis opacity using readCssVarNumber (resolves var() references via computed style)
    const opacity = readCssVarNumber(emphasisCssVar, 1)

    // Also get high and low emphasis opacities to check both
    const highEmphasisCssVar = `--recursica_brand_modes_${mode}_text-emphasis_high`
    const lowEmphasisCssVar = `--recursica_brand_modes_${mode}_text-emphasis_low`
    const highOpacity = readCssVarNumber(highEmphasisCssVar, 1)
    const lowOpacity = readCssVarNumber(lowEmphasisCssVar, 1)

    // Blend on-tone with tone using current emphasis opacity
    const blendedOnTone = blendHexWithOpacity(onToneHex, toneHex, opacity) ?? onToneHex
    const currentRatio = contrastRatio(toneHex, blendedOnTone)
    const passesAA = currentRatio >= AA

    // Read actual core black and white colors from CSS variables (not hardcoded)
    const coreHighContrastVar = `--recursica_brand_modes_${mode}_palettes_core-colors_high-contrast`
    const coreLowContrastVar = `--recursica_brand_modes_${mode}_palettes_core-colors_low-contrast`
    const blackHex = readCssVarResolved(coreHighContrastVar) || '#000000'
    const whiteHex = readCssVarResolved(coreLowContrastVar) || '#ffffff'
    const black = blackHex.startsWith('#') ? blackHex.toLowerCase() : `#${blackHex.toLowerCase()}`
    const white = whiteHex.startsWith('#') ? whiteHex.toLowerCase() : `#${whiteHex.toLowerCase()}`

    // Check high emphasis
    const blackHighBlended = blendHexWithOpacity(black, toneHex, highOpacity) ?? black
    const whiteHighBlended = blendHexWithOpacity(white, toneHex, highOpacity) ?? white
    const blackHighContrast = contrastRatio(toneHex, blackHighBlended)
    const whiteHighContrast = contrastRatio(toneHex, whiteHighBlended)
    const blackHighPasses = blackHighContrast >= AA
    const whiteHighPasses = whiteHighContrast >= AA

    // Check low emphasis
    const blackLowBlended = blendHexWithOpacity(black, toneHex, lowOpacity) ?? black
    const whiteLowBlended = blendHexWithOpacity(white, toneHex, lowOpacity) ?? white
    const blackLowContrast = contrastRatio(toneHex, blackLowBlended)
    const whiteLowContrast = contrastRatio(toneHex, whiteLowBlended)
    const blackLowPasses = blackLowContrast >= AA
    const whiteLowPasses = whiteLowContrast >= AA

    // Check current on-tone at each emphasis level individually
    const currentHighBlended = blendHexWithOpacity(onToneHex, toneHex, highOpacity) ?? onToneHex
    const currentLowBlended = blendHexWithOpacity(onToneHex, toneHex, lowOpacity) ?? onToneHex
    const currentHighPasses = contrastRatio(toneHex, currentHighBlended) >= AA
    const currentLowPasses = contrastRatio(toneHex, currentLowBlended) >= AA

    // Per-emphasis failure flags: a cell fails ONLY if black, white, AND the current on-tone all fail
    // This prevents false-positive warnings when compliance fixes use non-black/non-white tokens
    const highFailsAA = !currentHighPasses && !blackHighPasses && !whiteHighPasses
    const lowFailsAA = !currentLowPasses && !blackLowPasses && !whiteLowPasses

    // For current emphasis level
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
      highFailsAA,
      lowFailsAA,
      currentHighPasses,
      currentLowPasses,
    }
  }, [toneCssVar, onToneCssVar, emphasisCssVar, tokens, paletteKey, level, updateTrigger, mode])

  // Show "x" only if:
  // 1. Current on-tone doesn't pass AA (with opacity considered)
  // 2. AND both black and white (with opacity) don't pass AA
  // This means auto-fix has been attempted (trying both black and white) and failed
  // Show dot if current on-tone passes AA OR if black or white would pass (auto-fix would work)
  // If aaStatus is null (can't check), default to showing dot
  const showAAWarning = aaStatus
    ? !aaStatus.passesAA && !aaStatus.blackPasses && !aaStatus.whitePasses
    : false

  // If THIS cell's emphasis level fails AA, show warning icon
  const shouldOpenColorPicker = aaStatus
    ? emphasisType === 'high'
      ? !aaStatus.currentHighPasses
      : !aaStatus.currentLowPasses
    : false

  // Always prefer the low-emphasis compliance issue: its lower opacity is the harder
  // constraint, so any tone that passes at low emphasis automatically passes at high.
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

  return (
    <td
      className={`palette-box${isPrimary ? ' default' : ''}`}
      style={{
        backgroundColor: `var(${toneCssVar})`,
        cursor: 'pointer',
        position: 'relative',
        boxSizing: 'border-box',
        padding: isPrimary
          ? 'var(--recursica_brand_dimensions_general_md)'
          : `0 var(--recursica_brand_dimensions_general_md)`,
        width: isPrimary ? '20%' : undefined,
        flex: isPrimary ? '0 0 20%' : 1,
        minHeight: isPrimary ? '80px' : undefined,
        borderRadius: isPrimary
          ? emphasisType === 'high'
            ? 'var(--recursica_brand_dimensions_border-radii_default) var(--recursica_brand_dimensions_border-radii_default) 0 0'
            : '0 0 var(--recursica_brand_dimensions_border-radii_default) var(--recursica_brand_dimensions_border-radii_default)'
          : (() => {
              if (emphasisType === 'high' && isFirst) {
                return 'var(--recursica_brand_dimensions_border-radii_default) 0 0 0'
              }
              if (emphasisType === 'high' && isLast) {
                return '0 var(--recursica_brand_dimensions_border-radii_default) 0 0'
              }
              if (emphasisType === 'low' && isLast) {
                return '0 0 var(--recursica_brand_dimensions_border-radii_default) 0'
              }
              if (emphasisType === 'low' && isFirst) {
                return '0 0 0 var(--recursica_brand_dimensions_border-radii_default)'
              }
              return undefined
            })(),
        marginLeft: isPrimary ? `var(--recursica_brand_dimensions_general_sm)` : undefined,
        marginRight: isPrimary ? `var(--recursica_brand_dimensions_general_sm)` : undefined,
        display: isPrimary ? 'flex' : 'flex',
        flexDirection: isPrimary ? 'column' : 'column',
        alignItems: isPrimary ? 'center' : 'center',
        justifyContent: isPrimary
          ? emphasisType === 'high'
            ? 'flex-start'
            : 'flex-end'
          : 'center',
        alignContent: isPrimary ? undefined : 'space-around',
        gap: isPrimary ? 'var(--recursica_brand_dimensions_general_md)' : undefined,
      }}
      title={
        shouldOpenColorPicker
          ? 'On-tone color fails contrast'
          : !isPrimary &&
              aaStatus != null &&
              (!aaStatus.currentLowPasses || !aaStatus.currentHighPasses)
            ? 'Fix contrast before setting as default'
            : isPrimary
              ? undefined
              : `Set ${level} as default`
      }
      onMouseEnter={(e) => {
        setIsHovered(true)
        if (!shouldOpenColorPicker) {
          onMouseEnter()
        }
      }}
      onMouseLeave={(e) => {
        setIsHovered(false)
        if (!shouldOpenColorPicker) {
          onMouseLeave()
        }
      }}
      ref={cellRef}
      onClick={(e) => {
        // Non-primary cells: block setting as default when the current on-tone fails AA
        // at EITHER emphasis level — not just this cell's own level. A tone that passes
        // at high emphasis (full opacity) may still fail at low emphasis (blended).
        const currentOnToneFails =
          !isPrimary &&
          aaStatus != null &&
          (!aaStatus.currentLowPasses || !aaStatus.currentHighPasses)
        if (shouldOpenColorPicker || currentOnToneFails) {
          e.preventDefault()
          e.stopPropagation()
          setIsHovered(false)
          setSuggestOpen(true)
          return
        }
        // Tone is compliant (or primary already selected) — allow setting as default
        onClick()
      }}
    >
      {isPrimary ? (
        // For primary tone, show both high and low emphasis dots vertically stacked
        (() => {
          const highEmphasisCssVar = `--recursica_brand_modes_${mode}_text-emphasis_high`
          const lowEmphasisCssVar = `--recursica_brand_modes_${mode}_text-emphasis_low`
          const highOnToneCssVar = `--recursica_brand_modes_${mode}_palettes_${paletteKey}_${level}_color_on-tone`
          const lowOnToneCssVar = `--recursica_brand_modes_${mode}_palettes_${paletteKey}_${level}_color_on-tone`
          const WarningIcon = iconNameToReactComponent('warning')

          if (shouldOpenColorPicker) {
            const iconOnToneCssVar = emphasisType === 'high' ? highOnToneCssVar : lowOnToneCssVar
            const iconEmphasisCssVar =
              emphasisType === 'high' ? highEmphasisCssVar : lowEmphasisCssVar
            return emphasisType === 'high' ? (
              <>
                <div
                  style={{
                    color: `var(${iconOnToneCssVar})`,
                    opacity: `var(${iconEmphasisCssVar})`,
                    fontFamily: 'var(--recursica_brand_typography_caption-font-family)',
                    fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                    fontWeight: 'var(--recursica_brand_typography_caption-font-weight)',
                    letterSpacing: 'var(--recursica_brand_typography_caption-font-letter-spacing)',
                    lineHeight: 'var(--recursica_brand_typography_caption-line-height)',
                  }}
                >
                  {level}
                </div>
                <div
                  style={{
                    color: `var(${iconOnToneCssVar})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: `var(${iconEmphasisCssVar})`,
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
              </>
            ) : (
              <>
                <div
                  style={{
                    color: `var(${iconOnToneCssVar})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: `var(${iconEmphasisCssVar})`,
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
                <Chip variant="unselected" size="small" layer="layer-0">
                  Default
                </Chip>
              </>
            )
          }

          return (
            <>
              {emphasisType === 'high' && (
                <>
                  <div
                    style={{
                      color: `var(${highOnToneCssVar})`,
                      opacity: `var(${highEmphasisCssVar})`,
                      fontFamily: 'var(--recursica_brand_typography_caption-font-family)',
                      fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                      fontWeight: 'var(--recursica_brand_typography_caption-font-weight)',
                      letterSpacing:
                        'var(--recursica_brand_typography_caption-font-letter-spacing)',
                      lineHeight: 'var(--recursica_brand_typography_caption-line-height)',
                    }}
                  >
                    {level}
                  </div>
                  {!aaStatus?.currentHighPasses ? (
                    <div
                      className="palette-warning"
                      style={{
                        color: `var(${highOnToneCssVar})`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: `var(${highEmphasisCssVar})`,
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
                  ) : (
                    <div
                      className="palette-dot"
                      style={{
                        position: 'relative',
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        flexShrink: 0,
                        backgroundColor: `var(${highOnToneCssVar})`,
                        opacity: `var(${highEmphasisCssVar})`,
                      }}
                    />
                  )}
                </>
              )}
              {emphasisType === 'low' && (
                <>
                  {!aaStatus?.currentLowPasses ? (
                    <div
                      className="palette-warning"
                      style={{
                        color: `var(${lowOnToneCssVar})`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: `var(${lowEmphasisCssVar})`,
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
                  ) : (
                    <div
                      className="palette-dot"
                      style={{
                        position: 'relative',
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        flexShrink: 0,
                        backgroundColor: `var(${lowOnToneCssVar})`,
                        opacity: `var(${lowEmphasisCssVar})`,
                      }}
                    />
                  )}
                  <Chip variant="unselected" size="small" layer="layer-0">
                    Default
                  </Chip>
                </>
              )}
            </>
          )
        })()
      ) : shouldOpenColorPicker ? (
        (() => {
          const WarningIcon = iconNameToReactComponent('warning')
          return (
            <div
              className="palette-warning"
              style={{
                color: `var(${onToneCssVar})`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: `var(${emphasisCssVar})`,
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
          )
        })()
      ) : (
        <div
          className="palette-dot"
          style={{
            position: 'relative',
            width: '16px',
            height: '16px',
            backgroundColor: `var(${onToneCssVar})`,
            opacity: `var(${emphasisCssVar})`,
          }}
        />
      )}

      {shouldOpenColorPicker && isHovered && !suggestOpen && (
        <div
          data-recursica-layer="1"
          style={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            marginTop: 'var(--recursica_brand_dimensions_general_sm)',
            padding: `var(--recursica_brand_dimensions_general_md) var(--recursica_brand_dimensions_general_lg)`,
            backgroundColor: `var(${genericLayerProperty(1, 'surface')})`,
            border: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
            borderRadius: `var(--recursica_brand_dimensions_border-radii_default)`,
            boxShadow: layer1Elevation || '0 2px 8px rgba(0,0,0,0.15)',
            zIndex: 1000,
            minWidth: '200px',
            fontSize: '12px',
            whiteSpace: 'nowrap',
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div style={{ color: `var(${genericLayerText(1, 'color')})` }}>
            On-tone color fails contrast
          </div>
        </div>
      )}

      {!shouldOpenColorPicker &&
        !isPrimary &&
        isHovered &&
        !suggestOpen &&
        !(aaStatus != null && (!aaStatus.currentLowPasses || !aaStatus.currentHighPasses)) && (
          <div
            data-recursica-layer="1"
            style={{
              position: 'absolute',
              top: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginTop: 'var(--recursica_brand_dimensions_general_sm)',
              padding: `var(--recursica_brand_dimensions_general_md) var(--recursica_brand_dimensions_general_lg)`,
              backgroundColor: `var(${genericLayerProperty(1, 'surface')})`,
              border: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
              borderRadius: `var(--recursica_brand_dimensions_border-radii_default)`,
              boxShadow: layer1Elevation || '0 2px 8px rgba(0,0,0,0.15)',
              zIndex: 1000,
              fontSize: '12px',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <div style={{ color: `var(${genericLayerText(1, 'color')})` }}>
              Set {level} as default
            </div>
          </div>
        )}

      {/* Stop-propagation wrapper prevents portal click events from bubbling
          back to the <td> onClick and immediately reopening the modal. */}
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
    </td>
  )
}

export type PalettePrimaryIndicatorCellProps = {
  isPrimary: boolean
  isHovered: boolean
  onSetPrimary: () => void
}

export function PalettePrimaryIndicatorCell({
  isPrimary,
  isHovered,
  onSetPrimary,
}: PalettePrimaryIndicatorCellProps) {
  const { mode } = useThemeMode()
  const layer1Elevation = getLayerElevationBoxShadow(mode, 'layer-1')

  return (
    <td
      className={isPrimary ? 'default' : undefined}
      style={{ textAlign: 'center', verticalAlign: 'top', height: 28 }}
    >
      {isPrimary ? (
        <span
          style={{
            display: 'inline-block',
            fontSize: 11,
            lineHeight: '14px',
            padding: '2px 8px',
            border: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
            borderRadius: 999,
            background: 'transparent',
            textTransform: 'capitalize',
            color: `var(${genericLayerText(0, 'color')})`,
          }}
        >
          Default
        </span>
      ) : isHovered ? (
        <button
          onClick={onSetPrimary}
          style={{
            display: 'inline-block',
            fontSize: 11,
            lineHeight: '14px',
            padding: '2px 8px',
            border: `1px dashed var(${genericLayerProperty(1, 'border-color')})`,
            borderRadius: 999,
            background: 'transparent',
            textTransform: 'capitalize',
            cursor: 'pointer',
            color: `var(${genericLayerText(0, 'color')})`,
          }}
          title="Set as default"
        >
          Set as default
        </button>
      ) : null}
    </td>
  )
}
