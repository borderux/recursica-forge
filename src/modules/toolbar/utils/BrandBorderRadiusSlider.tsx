/**
 * Reusable Brand Border Radius Slider Component for Toolbars
 *
 * This component provides a consistent slider interface for properties that use
 * brand border radius tokens. It includes a "none" option and is used for
 * border-radius properties across all component toolbars.
 */

import React from 'react'
import { readCssVar, readCssVarResolved } from '../../../core/css/readCssVar'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { useVars } from '../../vars/VarsContext'
import { useCssVarsRevision } from '../../../components/hooks/useCssVar'
import { Slider } from '../../../components/adapters/Slider'
import { Label } from '../../../components/adapters/Label'
import { brandRoot } from '../../../core/types/brand'
import { objectAt } from '../../../core/types/json'

interface BrandBorderRadiusSliderProps {
  targetCssVar: string
  targetCssVars?: string[]
  label: string
  layer?: 'layer-0' | 'layer-1' | 'layer-2' | 'layer-3'
  disabled?: boolean
  editIcon?: React.ReactNode
  onEditIconClick?: (e: React.MouseEvent) => void
  editIconTitle?: string
}

export default function BrandBorderRadiusSlider({
  targetCssVar,
  targetCssVars = [],
  label,
  layer = 'layer-1',
  disabled,
  editIcon,
  onEditIconClick,
  editIconTitle,
}: BrandBorderRadiusSliderProps) {
  const { theme } = useVars()
  // The token list and the current selection are read from CSS variables during render
  useCssVarsRevision()

  // Build tokens list from border radius brand tokens
  const options: Array<{ name: string; value: number; label: string }> = []
  const borderRadius = objectAt(brandRoot(theme), 'dimensions', 'border-radii') ?? {}

  // Collect border radius dimensions
  Object.keys(borderRadius).forEach((radiusKey) => {
    const radiusValue = borderRadius[radiusKey]
    if (radiusValue && typeof radiusValue === 'object' && '$value' in radiusValue) {
      const cssVar = `--recursica_brand_dimensions_border-radii_${radiusKey}`
      const cssValue = readCssVar(cssVar)

      // Only add if the CSS var exists (has been generated)
      if (cssValue) {
        // Resolve to get numeric value
        const resolvedValue = readCssVarResolved(cssVar)
        let numericValue: number | undefined

        if (resolvedValue) {
          const match = resolvedValue.match(/^(-?\d+(?:\.\d+)?)/)
          if (match) {
            numericValue = parseFloat(match[1])
          }
        }

        // Convert radius key to label (e.g., "default" -> "Default", "sm" -> "Sm", "2xl" -> "2Xl")
        const label =
          radiusKey === 'default'
            ? 'Default'
            : radiusKey === 'sm'
              ? 'Sm'
              : radiusKey === 'md'
                ? 'Md'
                : radiusKey === 'lg'
                  ? 'Lg'
                  : radiusKey === 'xl'
                    ? 'Xl'
                    : radiusKey === '2xl'
                      ? '2Xl'
                      : radiusKey === 'none'
                        ? 'None'
                        : radiusKey.charAt(0).toUpperCase() + radiusKey.slice(1)

        options.push({
          name: cssVar,
          value: numericValue ?? 0,
          label,
        })
      }
    }
  })

  // Sort by value (lowest to highest); "none" (0px) naturally sorts first
  const tokens = options.sort((a, b) => a.value - b.value)

  const readCurrentIndex = (): number => {
    // Check inline style first (user overrides are always inline)
    const inlineValue = document.documentElement.style.getPropertyValue(targetCssVar).trim()

    // Use inline value if available, otherwise fall back to readCssVar (which checks computed)
    const currentValue = inlineValue || readCssVar(targetCssVar)

    if (!currentValue || currentValue === 'null' || currentValue === '') {
      // Null/empty means "none" - find the "none" token if it exists
      const noneIndex = tokens.findIndex(
        (t) =>
          t.name.includes('border-radii-none') ||
          (t.value === 0 && t.name.includes('border-radii')),
      )
      return noneIndex >= 0 ? noneIndex : 0
    }

    if (currentValue.trim().startsWith('var(--recursica_')) {
      // Try to find matching token by CSS var name
      const matchingIndex = tokens.findIndex((t) => {
        // Extract radius name from CSS var (e.g., "--recursica_brand_dimensions_border-radii_sm" -> "sm")
        const radiusName = t.name.replace('--recursica_brand_dimensions_border-radii_', '')
        return (
          currentValue.includes(`border-radii_${radiusName}`) ||
          currentValue.includes(`border-radii-${radiusName}`) ||
          currentValue.includes(`dimensions-border-radii-${radiusName}`)
        )
      })

      if (matchingIndex >= 0) {
        return matchingIndex
      }
    }

    // Try to resolve and match by pixel value
    const resolved = readCssVarResolved(targetCssVar)
    if (resolved) {
      const match = resolved.match(/^(-?\d+(?:\.\d+)?)px/i)
      if (match) {
        const pxValue = parseFloat(match[1])
        // If resolved to 0px, check if it matches the "none" token (if category supports it)
        if (pxValue === 0) {
          const noneIndex = tokens.findIndex((t) => t.name.includes('border-radii-none'))
          if (noneIndex >= 0) {
            return noneIndex
          }
        }

        // Find token with closest matching value
        const matchingIndex = tokens
          .map((t, idx) => ({ token: t, index: idx, diff: Math.abs((t.value ?? 0) - pxValue) }))
          .reduce(
            (closest, current) => {
              if (!closest) return current
              return current.diff < closest.diff ? current : closest
            },
            undefined as { token: (typeof tokens)[0]; index: number; diff: number } | undefined,
          )

        if (matchingIndex && matchingIndex.diff < 1) {
          return matchingIndex.index
        }
      }
    }

    // Default to first token (which should be "none") if no match
    return 0
  }

  const selectedIndex = readCurrentIndex()

  // Handle slider change
  const handleSliderChange = (value: number | [number, number]) => {
    const numValue = typeof value === 'number' ? value : value[0]
    const clampedIndex = Math.max(0, Math.min(tokens.length - 1, Math.round(numValue)))

    const selectedToken = tokens[clampedIndex]
    if (selectedToken) {
      const cssVars = targetCssVars.length > 0 ? targetCssVars : [targetCssVar]
      const tokenValue = `var(${selectedToken.name})`

      // Set CSS var to token reference
      cssVars.forEach((cssVar) => {
        updateCssVar(cssVar, tokenValue)
      })

      // Dispatch event after a small delay to ensure DOM has updated
      requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('cssVarsUpdated', {
            detail: { cssVars },
          }),
        )
      })
    }
  }

  const currentToken = tokens[selectedIndex]
  const displayLabel = currentToken ? currentToken.label : ''
  const minToken = tokens[0]
  const maxToken = tokens[tokens.length > 0 ? tokens.length - 1 : 0]
  const minLabel = minToken ? minToken.label : '0'
  const maxLabel = maxToken ? maxToken.label : '0'

  return (
    <div className="control-group">
      <Slider
        value={selectedIndex}
        onChange={handleSliderChange}
        min={0}
        max={tokens.length > 0 ? tokens.length - 1 : 0}
        type="discrete"
        step={1}
        layer={layer}
        layout="stacked"
        showInput={false}
        showValueLabel={true}
        valueLabel={displayLabel}
        minLabel={minLabel}
        maxLabel={maxLabel}
        showMinMaxLabels={false}
        disabled={disabled}
        label={
          label ? (
            <Label
              layer={layer}
              layout="stacked"
              editIcon={editIcon}
              onEditIconClick={onEditIconClick}
              editIconTitle={editIconTitle}
            >
              {label}
            </Label>
          ) : undefined
        }
      />
    </div>
  )
}
