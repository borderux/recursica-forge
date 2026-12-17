/**
 * applySuggestTone
 *
 * Shared utility for applying a "suggest-tone" compliance fix — updating a
 * scale token's hex value so the tone falls in a more accessible range.
 * Used by PaletteEmphasisCell's inline warning modal so it can share the
 * same logic as CompliancePage.handleSuggestApply without duplicating it.
 */

import { getVarsStore } from '../store/varsStore'
import { tokenColors } from '../css/cssVarBuilder'
import { updateBrandValue } from '../css/updateBrandValue'
import { traceToTokenRef } from './layerColorStepping'
import type { ComplianceIssue } from './ComplianceService'
import { cloneJson, isJsonObject, objectAt } from '../types/json'

export function applySuggestTone(
  issue: ComplianceIssue,
  newHex: string,
  family: string,
  level: string,
  newOnToneColor?: 'low-contrast' | 'high-contrast',
): void {
  const store = getVarsStore()
  const tokens = store.getState().tokens
  if (!tokens) return

  // Prefer the traced token reference over blind hex matching
  const traced = issue.toneCssVar ? traceToTokenRef(issue.toneCssVar) : null
  const resolvedFamily = traced?.family || family
  const resolvedLevel = traced?.level || level

  const tokensCopy = cloneJson(tokens)
  const scaleObj = objectAt(tokensCopy, 'tokens', 'colors', resolvedFamily)
  if (scaleObj && scaleObj[resolvedLevel]) {
    const levelNode = scaleObj[resolvedLevel]
    if (isJsonObject(levelNode) && '$value' in levelNode) {
      levelNode.$value = newHex
    } else {
      scaleObj[resolvedLevel] = { $type: 'color', $value: newHex }
    }
  }

  const normalizedLevel =
    resolvedLevel === '000'
      ? '000'
      : resolvedLevel === '1000'
        ? '1000'
        : String(resolvedLevel).padStart(3, '0')

  const tokenCssVar = tokenColors(resolvedFamily, normalizedLevel)

  // 1. Manually update tokens JSON so it's persisted for export
  store.setTokensSilent(tokensCopy)

  const cssUpdates: Record<string, string> = {
    [tokenCssVar]: newHex,
  }

  // 2. If the UI indicated that the on-tone needs to flip, update the brand value
  const targetCssVar =
    issue.suggestion?.targetCssVar ||
    (issue.toneCssVar ? issue.toneCssVar.replace(/_tone$/, '_on-tone') : null)

  if (newOnToneColor && targetCssVar) {
    // Determine the mode from the target CSS var path
    const modeMatch = targetCssVar.match(/modes_(light|dark)/)
    const mode = modeMatch ? modeMatch[1] : 'light'

    // Use core-color references (white.tone = scale-02.000, black.tone = scale-02.1000)
    const onToneValueJson =
      newOnToneColor === 'low-contrast'
        ? `{brand.modes.${mode}.palettes.core-colors.low-contrast.tone}`
        : `{brand.modes.${mode}.palettes.core-colors.high-contrast.tone}`
    const onToneCssVarValue =
      newOnToneColor === 'low-contrast'
        ? `var(--recursica_brand_modes_${mode}_palettes_core-colors_low-contrast_tone)`
        : `var(--recursica_brand_modes_${mode}_palettes_core-colors_high-contrast_tone)`

    // Update the brand JSON with JSON ref
    updateBrandValue(targetCssVar, onToneValueJson)
    // Update the DOM with CSS var ref to pass validation
    cssUpdates[targetCssVar] = onToneCssVarValue
  }

  // 3. Use writeCssVarsDirect to update DOM, track delta, and trigger compliance scan
  store.writeCssVarsDirect(cssUpdates)

  // 4. Trigger UI update
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent('paletteVarsChanged'))
  }, 100)
}
