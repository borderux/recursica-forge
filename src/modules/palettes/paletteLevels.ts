/**
 * Palette level helpers: dark-mode level reversal and on-tone selection for AA compliance.
 */
import { contrastRatio, blendHexWithOpacity } from '../theme/contrastUtil'
import { readCssVarNumber, readCssVarResolved } from '../../core/css/readCssVar'
import { paletteCore } from '../../core/css/cssVarBuilder'

// Dark mode reverses the palette levels: palette 1000 = lightest token (000),
// palette 000 = darkest token (1000). This map defines the reversal.
const DARK_MODE_LEVEL_MAP: Record<string, string> = {
  '000': '1000',
  '050': '900',
  '100': '800',
  '200': '700',
  '300': '600',
  '400': '500',
  '500': '400',
  '600': '300',
  '700': '200',
  '800': '100',
  '900': '050',
  '1000': '000',
}

/**
 * Get the token level to use for a given palette level.
 * In light mode, palette levels map 1:1 to token levels.
 * In dark mode, they are reversed (e.g., palette 1000 → token 000).
 */
export function getTokenLevelForMode(
  paletteLevel: string,
  mode: 'Light' | 'Dark' | 'light' | 'dark',
): string {
  const modeLower = mode.toLowerCase()
  if (modeLower === 'dark') {
    return DARK_MODE_LEVEL_MAP[paletteLevel] || paletteLevel
  }
  return paletteLevel
}

// Determine the correct on-tone color considering opacity for AA compliance.
// Returns the semantic core-color key ('high-contrast' or 'low-contrast') that
// provides the best readability against the given tone hex in the given mode.
export function pickOnToneWithOpacity(
  toneHex: string,
  modeLabel: 'Light' | 'Dark',
): 'high-contrast' | 'low-contrast' {
  const AA = 4.5
  const modeLower = modeLabel.toLowerCase()

  const hcHex =
    readCssVarResolved(paletteCore(modeLower, 'high-contrast')) ||
    (modeLower === 'dark' ? '#fcfcfc' : '#131313')
  const lcHex =
    readCssVarResolved(paletteCore(modeLower, 'low-contrast')) ||
    (modeLower === 'dark' ? '#131313' : '#fcfcfc')

  const hc = hcHex.startsWith('#') ? hcHex.toLowerCase() : `#${hcHex.toLowerCase()}`
  const lc = lcHex.startsWith('#') ? lcHex.toLowerCase() : `#${lcHex.toLowerCase()}`

  const hcBaseContrast = contrastRatio(toneHex, hc)
  const lcBaseContrast = contrastRatio(toneHex, lc)

  const highEmphasisOpacity = readCssVarNumber(
    `--recursica_brand_modes_${modeLower}_text-emphasis_high`,
  )
  const lowEmphasisOpacity = readCssVarNumber(
    `--recursica_brand_modes_${modeLower}_text-emphasis_low`,
  )

  const hcHighContrast = contrastRatio(
    toneHex,
    blendHexWithOpacity(hc, toneHex, highEmphasisOpacity),
  )
  const hcLowContrast = contrastRatio(toneHex, blendHexWithOpacity(hc, toneHex, lowEmphasisOpacity))
  const lcHighContrast = contrastRatio(
    toneHex,
    blendHexWithOpacity(lc, toneHex, highEmphasisOpacity),
  )
  const lcLowContrast = contrastRatio(toneHex, blendHexWithOpacity(lc, toneHex, lowEmphasisOpacity))

  const hcMeetsHighAA = hcHighContrast >= AA
  const hcMeetsLowAA = hcLowContrast >= AA
  const hcMeetsBothAA = hcMeetsHighAA && hcMeetsLowAA

  const lcMeetsHighAA = lcHighContrast >= AA
  const lcMeetsLowAA = lcLowContrast >= AA
  const lcMeetsBothAA = lcMeetsHighAA && lcMeetsLowAA

  if (hcMeetsBothAA && lcMeetsBothAA) {
    if (Math.abs(hcBaseContrast - lcBaseContrast) > 1.0) {
      return hcBaseContrast >= lcBaseContrast ? 'high-contrast' : 'low-contrast'
    }
    return hcLowContrast >= lcLowContrast ? 'high-contrast' : 'low-contrast'
  }

  if (hcMeetsBothAA) return 'high-contrast'
  if (lcMeetsBothAA) return 'low-contrast'

  if (hcMeetsLowAA && !lcMeetsLowAA) return 'high-contrast'
  if (lcMeetsLowAA && !hcMeetsLowAA) return 'low-contrast'

  if (hcMeetsHighAA && !lcMeetsHighAA) return 'high-contrast'
  if (lcMeetsHighAA && !hcMeetsHighAA) return 'low-contrast'

  if (Math.abs(hcBaseContrast - lcBaseContrast) > 0.5) {
    return hcBaseContrast >= lcBaseContrast ? 'high-contrast' : 'low-contrast'
  }
  return hcLowContrast >= lcLowContrast ? 'high-contrast' : 'low-contrast'
}
