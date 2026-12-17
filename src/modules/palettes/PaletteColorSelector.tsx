import { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from 'react'
import { useVars } from '../vars/VarsContext'
import { getTokenLevelForMode, pickOnToneWithOpacity } from './paletteLevels'
import {
  buildPaletteThemeIndex,
  indexPaletteValues,
  type PaletteThemeIndex,
} from './paletteThemeIndex'
import { colorScales, scaleKeyForAlias } from './colorScales'
import { readOverrides } from '../theme/tokenOverrides'
import { contrastRatio, blendHexWithOpacity } from '../theme/contrastUtil'
import { getAllFamilyNames, setFamilyNameByAlias } from '../../core/utils/familyNames'

import { readCssVarNumber, readCssVarResolved } from '../../core/css/readCssVar'
import { useThemeMode } from '../theme/ThemeModeContext'
import {
  parseTokenReference,
  type TokenReferenceContext,
} from '../../core/utils/tokenReferenceParser'
import { buildTokenIndex, resolveBraceRef } from '../../core/resolvers/tokens'
import { getVarsStore } from '../../core/store/varsStore'
import { Dropdown } from '../../components/adapters/Dropdown'
import { paletteCore } from '../../core/css/cssVarBuilder'
import { useCssVarsRevision } from '../../components/hooks/useCssVar'
import { brandModes, brandRoot } from '../../core/types/brand'
import {
  ensureObject,
  getJsonPath,
  isJsonObject,
  objectAt,
  unwrapValue,
  type JsonObject,
  type JsonValue,
} from '../../core/types/json'

/**
 * The token name for a family's level: `colors/<scale>/<level>` for a scale or one of its aliases,
 * else the old `color/<family>/<level>`.
 */
function familyTokenName(colorsRoot: JsonObject, family: string, level: string): string {
  const scaleKey = family.startsWith('scale-') ? family : scaleKeyForAlias(colorsRoot, family)
  return scaleKey ? `colors/${scaleKey}/${level}` : `color/${family}/${level}`
}

type PaletteColorSelectorProps = {
  paletteKey: string
  mode: 'Light' | 'Dark'
  primaryLevel: string
  headerLevels: string[]
  onFamilyChange?: (family: string) => void
}

export default function PaletteColorSelector({
  paletteKey,
  mode,
  headerLevels,
  onFamilyChange,
}: PaletteColorSelectorProps) {
  const { tokens: tokensJson, theme: themeJson, setTheme, palettes: palettesState } = useVars()
  // Detect which families are used by which palettes from theme JSON
  const familiesUsedByPalettes = useMemo(() => {
    const usedBy: Record<string, string> = {} // paletteKey -> family
    const themeIndex: PaletteThemeIndex = {}
    const root = brandRoot(themeJson)
    // Support both old structure (brand.light.*) and new structure (brand.modes.light.*)
    const modes = brandModes(themeJson)
    // Use 'palette' prefix (singular) to match resolver's buildThemeIndex
    indexPaletteValues(themeIndex, objectAt(modes, 'light', 'palettes'), 'palette', 'Light')
    indexPaletteValues(themeIndex, objectAt(modes, 'dark', 'palettes'), 'palette', 'Dark')
    // Also support old structure for backward compatibility
    indexPaletteValues(themeIndex, objectAt(root, 'light', 'palettes'), 'palette', 'Light')
    indexPaletteValues(themeIndex, objectAt(root, 'dark', 'palettes'), 'palette', 'Dark')

    // Build a deterministic map of aliases to scale keys
    const aliasToScaleKey: Record<string, string> = {}
    Object.entries(colorScales(tokensJson)).forEach(([scaleKey, scale]) => {
      if (!scaleKey.startsWith('scale-')) return
      if (isJsonObject(scale) && scale.alias && typeof scale.alias === 'string') {
        aliasToScaleKey[scale.alias] = scaleKey
      }
    })

    // Get existing palette keys from palettesState in deterministic order
    // Use array instead of Set to preserve order and ensure correct mapping
    const existingPaletteKeys: string[] = []
    if (palettesState?.dynamic) {
      palettesState.dynamic.forEach((p) => {
        if (p?.key) existingPaletteKeys.push(p.key)
      })
    }
    // Also include static palettes like 'neutral'
    if (!existingPaletteKeys.includes('neutral')) {
      existingPaletteKeys.push('neutral')
    }

    const checkLevels = ['200', '500', '400', '300']

    // Iterate through existing palettes in deterministic order (from palettesState)
    // This ensures each palette key maps to its correct family
    // Only detect families from the current mode — palettes are independent per mode
    const currentModeKey = mode.toLowerCase()
    const currentModeLabel = mode

    for (const pk of existingPaletteKeys) {
      // Check the current mode only
      for (const lvl of checkLevels) {
        const toneName = `palette/${pk}/${lvl}/color/tone`
        const toneRaw = themeIndex[`${currentModeLabel}::${toneName}`]?.value

        if (typeof toneRaw === 'string') {
          // Use centralized parser to check for token references
          const tokenIndex = buildTokenIndex(tokensJson)
          const context: TokenReferenceContext = {
            currentMode: currentModeKey as 'light' | 'dark',
            tokenIndex,
          }
          const parsed = parseTokenReference(toneRaw, context)
          if (parsed && parsed.type === 'token') {
            let familyName: string | null = null

            // Handle new colors format (colors.scale-XX.level or colors.alias.level)
            if (parsed.path.length >= 2 && parsed.path[0] === 'colors') {
              const scaleOrAlias = parsed.path[1]
              // If it's a scale key, use it directly
              if (scaleOrAlias.startsWith('scale-')) {
                familyName = scaleOrAlias
              } else {
                // It's an alias - look up the scale key
                familyName = aliasToScaleKey[scaleOrAlias] || scaleOrAlias
              }
            }

            if (familyName) {
              // Store the mapping for this specific palette key
              usedBy[pk] = familyName
              break // Found family for this palette, move to next palette
            }
          }
        }
      }
    }

    return usedBy
  }, [themeJson, tokensJson, palettesState, mode])

  // Get available color families
  const allFamilies = useMemo(() => {
    const fams = new Set<string>()
    // Add families from new colors structure (use scale keys, not aliases, for internal tracking)
    Object.keys(colorScales(tokensJson)).forEach((scaleKey) => {
      if (scaleKey.startsWith('scale-')) {
        fams.add(scaleKey) // Use scale key for internal tracking
      }
    })

    // Add from overrides
    Object.keys(readOverrides()).forEach((name) => {
      if (name.startsWith('color/')) {
        const parts = name.split('/')
        const fam = parts[1]
        if (fam && fam !== 'translucent') fams.add(fam)
      } else if (name.startsWith('colors/')) {
        const parts = name.split('/')
        const scaleOrAlias = parts[1]
        if (scaleOrAlias && scaleOrAlias.startsWith('scale-')) {
          fams.add(scaleOrAlias)
        }
      }
    })

    fams.delete('translucent')
    const list = Array.from(fams)
    list.sort((a, b) => {
      // Sort scale keys together, then other families
      const aIsScale = a.startsWith('scale-')
      const bIsScale = b.startsWith('scale-')
      if (aIsScale && !bIsScale) return 1
      if (!aIsScale && bIsScale) return -1
      if (a === 'gray' && b !== 'gray') return -1
      if (b === 'gray' && a !== 'gray') return 1
      return a.localeCompare(b)
    })
    return list
  }, [tokensJson])

  // Filter families to exclude those used by other palettes
  const families = useMemo(() => {
    const familiesUsedByOthers = new Set<string>()

    Object.entries(familiesUsedByPalettes).forEach(([pk, fam]) => {
      if (pk !== paletteKey) {
        familiesUsedByOthers.add(fam)
      }
    })

    const currentPaletteFamily = familiesUsedByPalettes[paletteKey]

    return allFamilies.filter((fam) => {
      // Include if not used by others, or if it's the current palette's family
      return !familiesUsedByOthers.has(fam) || currentPaletteFamily === fam
    })
  }, [allFamilies, familiesUsedByPalettes, paletteKey])

  // Get token value by name - memoize to prevent unnecessary recalculations
  const getTokenValueByName = useCallback(
    (tokenName: string): string | number | undefined => {
      const parts = tokenName.split('/')
      const overrideMap = readOverrides()
      let rawValue: JsonValue | undefined = undefined

      // Check overrides first
      if (overrideMap[tokenName]) {
        rawValue = overrideMap[tokenName]
      } else {
        // Handle new format: colors/scale-XX/level or colors/alias/level
        if (parts[0] === 'colors' && parts.length >= 3) {
          const scaleOrAlias = parts[1]
          const level = parts[2]
          const colorsRoot = colorScales(tokensJson)

          // If it's a scale key (starts with "scale-"), get directly; an alias names its scale
          const scaleKey = scaleOrAlias.startsWith('scale-')
            ? scaleOrAlias
            : scaleKeyForAlias(colorsRoot, scaleOrAlias)
          if (scaleKey) rawValue = getJsonPath(colorsRoot, [scaleKey, level, '$value'])
        }

        // Handle old format: color/family/level
        if (rawValue === undefined && parts[0] === 'color' && parts.length >= 3) {
          const family = parts[1]
          const level = parts[2]
          rawValue = getJsonPath(tokensJson, ['tokens', 'colors', family, level, '$value'])
        }
      }

      if (rawValue !== undefined && typeof rawValue === 'string') {
        const tokenIndex = buildTokenIndex(tokensJson)
        const resolved = resolveBraceRef(rawValue, tokenIndex)
        if (typeof resolved === 'string' && resolved.trim().startsWith('{')) {
          return undefined
        }
        return resolved
      }

      return typeof rawValue === 'number' ? rawValue : undefined
    },
    [tokensJson],
  )

  // Detect current family from theme (use the already computed familiesUsedByPalettes)
  // Convert scale keys to aliases for display
  const detectFamilyFromTheme = useMemo(() => {
    return familiesUsedByPalettes[paletteKey] || null
  }, [familiesUsedByPalettes, paletteKey])

  const [selectedFamily, setSelectedFamily] = useState<string>(() => {
    const detected = detectFamilyFromTheme
    if (detected) return detected
    return families[0] || ''
  })

  // Sync selectedFamily when the theme changes externally (import, reset, randomize).
  // Only a change in the detected family syncs, so a user-initiated dropdown change is not
  // reverted by the stale detected value while setTheme is still propagating.
  const [prevDetectedFamily, setPrevDetectedFamily] = useState(detectFamilyFromTheme)
  if (detectFamilyFromTheme !== prevDetectedFamily) {
    setPrevDetectedFamily(detectFamilyFromTheme)
    if (detectFamilyFromTheme) {
      setSelectedFamily(detectFamilyFromTheme)
    }
  }

  // Also listen for theme reset to force refresh. The handler waits briefly for the reset theme
  // to propagate, then reads the latest render's detection through a ref rather than the values
  // captured when the event fired.
  const familyAfterResetRef = useRef('')
  useLayoutEffect(() => {
    familyAfterResetRef.current = familiesUsedByPalettes[paletteKey] || families[0] || ''
  })
  useEffect(() => {
    let resetTimeout: ReturnType<typeof setTimeout> | undefined
    const handleThemeReset = () => {
      clearTimeout(resetTimeout)
      resetTimeout = setTimeout(() => {
        if (familyAfterResetRef.current) setSelectedFamily(familyAfterResetRef.current)
      }, 50)
    }
    window.addEventListener('themeReset', handleThemeReset)
    return () => {
      clearTimeout(resetTimeout)
      window.removeEventListener('themeReset', handleThemeReset)
    }
  }, [])

  // Build theme index to read token levels from recursica_brand.json (needed for recheckAACompliance)
  const themeIndex = useMemo(() => {
    return buildPaletteThemeIndex(themeJson)
  }, [themeJson])

  // Helper to get token level from recursica_brand.json for a given palette level
  const getTokenLevelForPaletteLevel = useCallback(
    (paletteLevel: string): string | null => {
      const toneName = `palette/${paletteKey}/${paletteLevel}/color/tone`
      const toneRaw = themeIndex[`${mode}::${toneName}`]?.value
      if (typeof toneRaw === 'string') {
        const context: TokenReferenceContext = {
          currentMode: mode.toLowerCase() as 'light' | 'dark',
          tokenIndex: buildTokenIndex(tokensJson),
          theme: themeJson,
        }
        const parsed = parseTokenReference(toneRaw, context)
        if (
          parsed &&
          parsed.type === 'token' &&
          parsed.path.length >= 3 &&
          parsed.path[0] === 'colors'
        ) {
          return parsed.path[2] // Return the token level (e.g., '050' for dark mode neutral 1000)
        }
      }
      return null
    },
    [themeIndex, mode, paletteKey, tokensJson, themeJson],
  )

  // Re-check AA compliance for a palette when token values change
  // If family is provided, only re-check if this palette uses that family
  // If family is not provided (e.g., when core colors or opacities change), always re-check
  const recheckAACompliance = useCallback(
    (family?: string) => {
      if (family !== undefined && family !== selectedFamily) return

      // Use selectedFamily if family is not provided
      const familyToUse = family || selectedFamily
      if (!familyToUse) return

      const modeLower = mode.toLowerCase()

      // Store verified on-tone values for theme JSON update
      const verifiedOnTones: Record<string, 'high-contrast' | 'low-contrast'> = {}

      // Resolve the correct token path format for the family
      const resolveTokenName = (familyKey: string, level: string): string =>
        familyTokenName(colorScales(tokensJson), familyKey, level)

      // Calculate on-tone values for all levels first
      headerLevels.forEach((lvl) => {
        // Get the actual token level from recursica_brand.json (not the palette level)
        const tokenLevel = getTokenLevelForPaletteLevel(lvl) || lvl
        const tokenName = resolveTokenName(familyToUse, tokenLevel)
        const hex = getTokenValueByName(tokenName)
        if (typeof hex === 'string') {
          const hcHex =
            readCssVarResolved(paletteCore(modeLower, 'high-contrast')) ||
            (modeLower === 'dark' ? '#fcfcfc' : '#131313')
          const lcHex =
            readCssVarResolved(paletteCore(modeLower, 'low-contrast')) ||
            (modeLower === 'dark' ? '#131313' : '#fcfcfc')
          const normalizedHC = hcHex.startsWith('#')
            ? hcHex.toLowerCase()
            : `#${hcHex.toLowerCase()}`
          const normalizedLC = lcHex.startsWith('#')
            ? lcHex.toLowerCase()
            : `#${lcHex.toLowerCase()}`

          const highEmphasisOpacity = readCssVarNumber(
            `--recursica_brand_modes_${modeLower}_text-emphasis_high`,
          )
          const lowEmphasisOpacity = readCssVarNumber(
            `--recursica_brand_modes_${modeLower}_text-emphasis_low`,
          )
          const AA = 4.5

          const hcHighContrast = contrastRatio(
            hex,
            blendHexWithOpacity(normalizedHC, hex, highEmphasisOpacity),
          )
          const hcLowContrast = contrastRatio(
            hex,
            blendHexWithOpacity(normalizedHC, hex, lowEmphasisOpacity),
          )
          const lcHighContrast = contrastRatio(
            hex,
            blendHexWithOpacity(normalizedLC, hex, highEmphasisOpacity),
          )
          const lcLowContrast = contrastRatio(
            hex,
            blendHexWithOpacity(normalizedLC, hex, lowEmphasisOpacity),
          )

          const hcPassesHigh = hcHighContrast >= AA
          const hcPassesLow = hcLowContrast >= AA
          const hcPassesBoth = hcPassesHigh && hcPassesLow

          const lcPassesHigh = lcHighContrast >= AA
          const lcPassesLow = lcLowContrast >= AA
          const lcPassesBoth = lcPassesHigh && lcPassesLow

          // Priority: both pass > low emphasis > high emphasis > baseline contrast
          let onToneCore: 'high-contrast' | 'low-contrast'
          if (hcPassesBoth && lcPassesBoth) {
            onToneCore = hcLowContrast >= lcLowContrast ? 'high-contrast' : 'low-contrast'
          } else if (hcPassesBoth) {
            onToneCore = 'high-contrast'
          } else if (lcPassesBoth) {
            onToneCore = 'low-contrast'
          } else if (hcPassesLow || lcPassesLow) {
            onToneCore = hcPassesLow ? 'high-contrast' : 'low-contrast'
          } else if (hcPassesHigh || lcPassesHigh) {
            onToneCore = hcPassesHigh ? 'high-contrast' : 'low-contrast'
          } else {
            const hcBase = contrastRatio(hex, normalizedHC)
            const lcBase = contrastRatio(hex, normalizedLC)
            onToneCore = hcBase >= lcBase ? 'high-contrast' : 'low-contrast'
          }

          verifiedOnTones[lvl] = onToneCore
        }
      })

      // Update theme JSON — recomputeAndApplyAll will generate CSS vars via buildPaletteVars
      if (setTheme && themeJson) {
        try {
          const themeCopy = getVarsStore().getLatestThemeCopy()
          const root = objectAt(themeCopy, 'brand') ?? themeCopy

          // Only update on-tone values for the current mode — palettes are independent per mode
          const currentModeKey = modeLower
          const paletteNode = objectAt(root, currentModeKey, 'palettes', paletteKey)
          if (paletteNode) {
            headerLevels.forEach((lvl) => {
              // Get the actual token level from recursica_brand.json (not the palette level)
              const tokenLevel = getTokenLevelForPaletteLevel(lvl) || lvl
              const tokenName = resolveTokenName(familyToUse, tokenLevel)
              const hex = getTokenValueByName(tokenName)
              if (typeof hex === 'string') {
                // Use verified value for current mode
                const onToneCore: 'high-contrast' | 'low-contrast' =
                  verifiedOnTones[lvl] || 'high-contrast'

                ensureObject(ensureObject(paletteNode, lvl), 'color')['on-tone'] = {
                  $type: 'color',
                  $value: `{brand.palettes.core-colors.${onToneCore}.tone}`,
                }
              }
            })
          }

          // setTheme triggers recomputeAndApplyAll → buildPaletteVars → applyCssVars
          // No direct updateCssVar calls needed — buildPaletteVars is the single source
          setTheme(themeCopy)
        } catch (err) {
          console.error('Failed to update theme for AA compliance:', err)
        }
      }
    },
    [
      selectedFamily,
      mode,
      paletteKey,
      headerLevels,
      getTokenValueByName,
      setTheme,
      themeJson,
      tokensJson,
      getTokenLevelForPaletteLevel,
    ],
  )

  // Listen for requests to re-check all palette on-tone colors
  useEffect(() => {
    const handler = () => {
      // Re-check AA compliance for this palette when core colors or emphasis opacities change
      // Don't pass family parameter so it re-checks regardless of family
      if (selectedFamily) {
        recheckAACompliance()
      }
    }
    window.addEventListener('recheckAllPaletteOnTones', handler)
    return () => {
      window.removeEventListener('recheckAllPaletteOnTones', handler)
    }
  }, [selectedFamily, recheckAACompliance])

  useEffect(() => {
    const handler = (ev: Event) => {
      const detail: unknown = ev instanceof CustomEvent ? ev.detail : undefined
      if (!detail || typeof detail !== 'object' || !('name' in detail)) return

      // Check if a color token was changed
      const tokenName = detail.name
      if (tokenName && typeof tokenName === 'string' && tokenName.startsWith('color/')) {
        const parts = tokenName.split('/')
        if (parts.length >= 3) {
          const changedFamily = parts[1]
          // If this palette uses the changed family, re-check AA compliance
          if (selectedFamily === changedFamily) {
            recheckAACompliance(changedFamily)
          }
        }
      }
    }
    window.addEventListener('tokenOverridesChanged', handler)
    return () => window.removeEventListener('tokenOverridesChanged', handler)
  }, [selectedFamily, recheckAACompliance])

  // Update theme JSON and CSS variables when family changes
  const updatePaletteForFamily = (family: string) => {
    if (!setTheme || !themeJson) return

    try {
      const themeCopy = getVarsStore().getLatestThemeCopy()
      const root = objectAt(themeCopy, 'brand') ?? themeCopy
      // Support both old structure (brand.light.*) and new structure (brand.modes.light.*)
      const targetRoot = objectAt(root, 'modes') ?? root

      // Only update the current mode — palettes are independent per mode
      const currentModeKey = mode.toLowerCase()
      const currentModeLabel = mode
      const paletteNode = ensureObject(
        ensureObject(ensureObject(targetRoot, currentModeKey), 'palettes'),
        paletteKey,
      )
      const colorsRoot = colorScales(tokensJson)

      headerLevels.forEach((lvl) => {
        const color = ensureObject(ensureObject(paletteNode, lvl), 'color')

        // In dark mode, palette levels are reversed (1000 = lightest token, 000 = darkest)
        const tokenLevel = getTokenLevelForMode(lvl, mode)

        // Determine the correct token reference format based on family type
        // If family is a scale key (starts with "scale-"), use colors format
        // Otherwise, check if it's an alias that maps to a scale, or use old color format
        // A scale key, or an alias that maps to a scale, uses the colors format; anything else is
        // an old color family
        const scaleKey = family.startsWith('scale-') ? family : scaleKeyForAlias(colorsRoot, family)
        const tokenRef = scaleKey
          ? `{tokens.colors.${scaleKey}.${tokenLevel}}`
          : `{tokens.color.${family}.${tokenLevel}}`

        // Update tone to reference the new family token
        color.tone = {
          $type: 'color',
          $value: tokenRef,
        }

        // Determine on-tone color considering opacity for AA compliance
        const tokenName = familyTokenName(colorsRoot, family, tokenLevel)
        const hex = getTokenValueByName(tokenName)
        if (typeof hex === 'string') {
          const onToneCore = pickOnToneWithOpacity(hex, currentModeLabel)
          // Update on-tone to reference the correct core color (white or black)
          // Use short alias format (no theme path)
          color['on-tone'] = {
            $type: 'color',
            $value: `{brand.palettes.core-colors.${onToneCore}.tone}`,
          }
        }
      })

      // setTheme triggers recomputeAndApplyAll → buildPaletteVars → applyCssVars
      setTheme(themeCopy)

      // Compliance scan runs via scheduleComplianceScan after setTheme → recomputeAndApplyAll

      // Dispatch event to notify that palette vars changed (user-initiated action)
      window.dispatchEvent(new CustomEvent('paletteVarsChanged'))

      // Call optional callback
      onFamilyChange?.(family)
    } catch (err) {
      console.error('Failed to update palette for family:', err)
    }
  }

  const handleFamilySelect = (family: string) => {
    if (family !== selectedFamily) {
      setSelectedFamily(family)
      updatePaletteForFamily(family)
    }
  }

  // Helper to get alias name and 500 tone color for a family/scale
  const getFamilyInfo = useCallback(
    (fam: string): { alias: string; primaryHex: string | undefined } => {
      const colorsRoot = colorScales(tokensJson)
      const overrideMap = readOverrides()
      const level500 = '500' // Always use 500 tone for the swatch

      // Check if it's a scale key (starts with "scale-")
      if (fam.startsWith('scale-')) {
        const scale = objectAt(colorsRoot, fam)
        if (scale) {
          const alias = typeof scale.alias === 'string' && scale.alias ? scale.alias : fam
          // Try to get 500 tone color from overrides first
          const overrideTokenName = `colors/${fam}/${level500}`
          const overrideValue = overrideMap[overrideTokenName]
          if (
            overrideValue &&
            typeof overrideValue === 'string' &&
            /^#?[0-9a-f]{6}$/i.test(overrideValue)
          ) {
            return {
              alias,
              primaryHex: (overrideValue.startsWith('#')
                ? overrideValue
                : `#${overrideValue}`
              ).toLowerCase(),
            }
          }
          // Get 500 tone color from the scale
          const tone500Value = unwrapValue(scale[level500])
          const primaryHex =
            typeof tone500Value === 'string' && /^#?[0-9a-f]{6}$/i.test(tone500Value)
              ? (tone500Value.startsWith('#') ? tone500Value : `#${tone500Value}`).toLowerCase()
              : (getTokenValueByName(`colors/${fam}/${level500}`) as string | undefined)
          return { alias, primaryHex }
        }
      } else {
        // It's an alias or old format family - find the scale that has this alias
        for (const [scaleKey, scaleObj] of Object.entries(colorsRoot)) {
          if (!scaleKey.startsWith('scale-')) continue
          if (isJsonObject(scaleObj) && scaleObj.alias === fam) {
            // Try to get 500 tone color from overrides first
            const overrideTokenName = `colors/${scaleKey}/${level500}`
            const overrideValue = overrideMap[overrideTokenName]
            if (
              overrideValue &&
              typeof overrideValue === 'string' &&
              /^#?[0-9a-f]{6}$/i.test(overrideValue)
            ) {
              return {
                alias: fam,
                primaryHex: (overrideValue.startsWith('#')
                  ? overrideValue
                  : `#${overrideValue}`
                ).toLowerCase(),
              }
            }
            const tone500Value = unwrapValue(scaleObj[level500])
            const primaryHex =
              typeof tone500Value === 'string' && /^#?[0-9a-f]{6}$/i.test(tone500Value)
                ? (tone500Value.startsWith('#') ? tone500Value : `#${tone500Value}`).toLowerCase()
                : (getTokenValueByName(`colors/${scaleKey}/${level500}`) as string | undefined)
            return { alias: fam, primaryHex }
          }
        }
      }

      // Fallback to old structure
      const overrideTokenName = `color/${fam}/${level500}`
      const overrideValue = overrideMap[overrideTokenName]
      if (
        overrideValue &&
        typeof overrideValue === 'string' &&
        /^#?[0-9a-f]{6}$/i.test(overrideValue)
      ) {
        return {
          alias: fam,
          primaryHex: (overrideValue.startsWith('#')
            ? overrideValue
            : `#${overrideValue}`
          ).toLowerCase(),
        }
      }
      const primaryHex = getTokenValueByName(`color/${fam}/${level500}`) as string | undefined
      return { alias: fam, primaryHex }
    },
    [tokensJson, getTokenValueByName],
  )

  return (
    <FamilyDropdown
      families={families}
      selectedFamily={selectedFamily}
      onSelect={handleFamilySelect}
      getFamilyInfo={getFamilyInfo}
    />
  )
}

let ntcReadyPromise: Promise<void> | null = null
function ensureNtcLoaded(): Promise<void> {
  if (window.ntc) return Promise.resolve()
  if (ntcReadyPromise) return ntcReadyPromise
  ntcReadyPromise = new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://chir.ag/projects/ntc/ntc.js'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Failed to load ntc.js'))
    document.head.appendChild(s)
  })
  return ntcReadyPromise
}

async function getNtcName(hex: string): Promise<string | null> {
  await ensureNtcLoaded()
  const res = window.ntc?.name(hex)
  if (Array.isArray(res) && typeof res[1] === 'string' && res[1]) return res[1]
  return null
}

// FamilyDropdown component
function FamilyDropdown({
  families,
  selectedFamily,
  onSelect,
  getFamilyInfo,
}: {
  families: string[]
  selectedFamily: string
  onSelect: (fam: string) => void
  getFamilyInfo: (fam: string) => { alias: string; primaryHex: string | undefined }
}) {
  const { mode } = useThemeMode()
  // Friendly names are read from CSS variables during render
  useCssVarsRevision()

  useEffect(() => {
    void (async () => {
      const map = getAllFamilyNames()
      let changed = false
      for (const fam of families) {
        const { alias, primaryHex } = getFamilyInfo(fam)
        // Use alias as the key for friendly names
        if (map[alias]) continue
        if (typeof primaryHex === 'string' && /^#?[0-9a-fA-F]{6}$/.test(primaryHex.trim())) {
          const normalized = primaryHex.startsWith('#') ? primaryHex : `#${primaryHex}`
          const label = await getNtcName(normalized)
          if (label && label.trim()) {
            map[alias] = label.trim()
            changed = true
          }
        }
      }
      if (changed) {
        // Persist each changed name to CSS var
        for (const fam of families) {
          const { alias } = getFamilyInfo(fam)
          if (map[alias]) setFamilyNameByAlias(alias, map[alias])
        }
      }
    })()
  }, [families, getFamilyInfo])

  const titleCase = (s: string) =>
    (s || '')
      .replace(/[-_/]+/g, ' ')
      .replace(/\b\w/g, (m) => m.toUpperCase())
      .trim()

  const getFriendlyName = (family: string): string => {
    const { alias } = getFamilyInfo(family)
    const names = getAllFamilyNames()
    const v = names[alias]
    if (typeof v === 'string' && v.trim()) return titleCase(v)
    return titleCase(alias)
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Dropdown
        items={families.map((fam) => {
          const { primaryHex } = getFamilyInfo(fam)
          return {
            value: fam,
            label: getFriendlyName(fam),
            leadingIcon: (
              <span
                aria-hidden
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 3,
                  border: `1px solid var(--recursica_brand_modes_${mode.toLowerCase()}_layers_layer-1_properties_border-color)`,
                  background: primaryHex || 'transparent',
                  display: 'inline-block',
                }}
              />
            ),
          }
        })}
        value={selectedFamily}
        onChange={(value) => onSelect(value)}
        placeholder="Select color family..."
        layer="layer-1"
        layout="stacked"
        disableTopBottomMargin={true}
        zIndex={1200}
      />
    </div>
  )
}
