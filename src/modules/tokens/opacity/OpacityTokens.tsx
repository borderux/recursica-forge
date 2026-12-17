import React, { useEffect, useMemo, useState } from 'react'
import { useVars } from '../../vars/VarsContext'
import {
  readOverrides,
  setOverride,
  writeOverrides,
  type TokenOverrides,
} from '../../theme/tokenOverrides'
import tokensImport from '../../../../recursica_tokens.json'
import OpacityPickerOverlay from '../../pickers/OpacityPickerOverlay'
import { Slider } from '../../../components/adapters/Slider'
import { ResetButton } from '../../../components/shared/ResetButton'
import { genericLayerText } from '../../../core/css/cssVarBuilder'
import { isJsonObject, objectAt, type JsonObject, type JsonValue } from '../../../core/types/json'

/** The opacity group, under its plural name or the legacy singular one. */
function opacitySource(doc: JsonValue): JsonObject {
  return objectAt(doc, 'tokens', 'opacities') ?? objectAt(doc, 'tokens', 'opacity') ?? {}
}

function toTitleCase(label: string): string {
  return (label || '')
    .replace(/[-_/]+/g, ' ')
    .replace(/\w\S*/g, (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase())
    .trim()
}

export default function OpacityTokens() {
  const { tokens: tokensJson, updateToken } = useVars()
  // Store original values from JSON import
  const originalValues = useMemo(() => {
    const map: Record<string, number> = {}
    const src = opacitySource(tokensImport)
    Object.keys(src)
      .filter((k) => !k.startsWith('$') && !k.startsWith('elevation-'))
      .forEach((k) => {
        const v = objectAt(src, k)?.$value
        const num = typeof v === 'number' ? v : Number(v)
        if (Number.isFinite(num)) map[`opacities/${k}`] = num
      })
    return map
  }, []) // Only compute once on mount

  const flattened = useMemo(() => {
    const list: Array<{ name: string; value: number }> = []
    // Support both plural (opacities) and singular (opacity) for backwards compatibility
    const src = opacitySource(tokensJson)
    Object.keys(src)
      .filter((k) => !k.startsWith('$') && !k.startsWith('elevation-'))
      .forEach((k) => {
        const v = objectAt(src, k)?.$value
        const num = typeof v === 'number' ? v : Number(v)
        if (Number.isFinite(num)) list.push({ name: `opacities/${k}`, value: num })
      })
    return list
  }, [tokensJson])

  // Local state to track slider values during drag (for smooth UI feedback)
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({})

  // Clear local slider values when the overrides are reset
  useEffect(() => {
    const handler = (ev: Event) => {
      if (ev instanceof CustomEvent && isJsonObject(ev.detail) && ev.detail.reset) {
        setSliderValues({})
      }
    }
    window.addEventListener('tokenOverridesChanged', handler)
    return () => window.removeEventListener('tokenOverridesChanged', handler)
  }, [])
  const overrides = readOverrides()

  // Re-read values when tokens are updated via updateToken (from store updates)
  // Also clear slider values when store resets
  const [prevTokensJson, setPrevTokensJson] = useState(tokensJson)
  if (tokensJson !== prevTokensJson) {
    setPrevTokensJson(tokensJson)
    setSliderValues({})
  }

  const items = useMemo(() => {
    // Return items in their original order without sorting
    return flattened
  }, [flattened])

  const toPctNumber = (v: number | string) => {
    const n = typeof v === 'number' ? v : parseFloat(v)
    if (!Number.isFinite(n)) return 0
    return n <= 1 ? Math.round(n * 100) : Math.round(n)
  }

  const handleReset = () => {
    // Clear local slider values so they read from store
    setSliderValues({})

    // Restore opacity values from original values and update tokens in store
    Object.keys(originalValues).forEach((tokenName) => {
      const num = originalValues[tokenName]
      if (Number.isFinite(num)) {
        // Update token in store (this updates CSS vars)
        updateToken(tokenName, num)
        // Also update override for backwards compatibility
        setOverride(tokenName, num)
      }
    })

    // Remove all opacity overrides that aren't in the original JSON
    const all = readOverrides()
    const updated: TokenOverrides = {}

    // Keep all non-opacity overrides
    Object.keys(all).forEach((k) => {
      if (!k.startsWith('opacities/')) {
        updated[k] = all[k]
      }
    })

    // Add back only the original opacity values
    Object.keys(originalValues).forEach((tokenName) => {
      updated[tokenName] = originalValues[tokenName]
    })

    writeOverrides(updated)

    window.dispatchEvent(
      new CustomEvent('tokenOverridesChanged', { detail: { all: updated, reset: true } }),
    )
  }

  return (
    <>
      <OpacityPickerOverlay />
      <div style={{ display: 'grid', gap: 0 }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 'var(--recursica_brand_dimensions_gutters_vertical)',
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
              color: `var(${genericLayerText(0, 'color')})`,
              opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
            }}
          >
            Opacity
          </h2>
          <ResetButton onReset={() => handleReset()} layer="layer-1" />
        </div>

        {/* Rows */}
        <div style={{ display: 'grid', gap: 'var(--recursica_brand_dimensions_general_sm)' }}>
          {items.map((it) => {
            const rawName = it.name.replace('opacities/', '')
            const label = toTitleCase(rawName)
            // Read current value from store (tokensJson) first, then fall back to overrides, then original value
            const storeValue = (() => {
              const v = objectAt(opacitySource(tokensJson), rawName)?.$value
              const num = typeof v === 'number' ? v : Number(v)
              if (Number.isFinite(num)) return num
              return null
            })()
            const currentRaw = storeValue ?? overrides[it.name] ?? it.value
            // Use local slider value if dragging, otherwise use store/override value
            const current = sliderValues[it.name] ?? toPctNumber(currentRaw)
            const isDisabled = rawName === 'invisible' || rawName === 'solid'

            return (
              <div
                key={it.name}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr auto auto',
                  gap: 'var(--recursica_brand_dimensions_general_md)',
                  alignItems: 'center',
                  paddingTop: 0,
                  paddingBottom: 0,
                }}
              >
                <label
                  htmlFor={it.name}
                  style={{
                    fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                    color: `var(${genericLayerText(0, 'color')})`,
                    opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                    minWidth: 80,
                  }}
                >
                  {label}
                </label>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Slider
                    value={current}
                    onChange={(val) => {
                      // Update local state for smooth UI feedback during drag
                      const num = typeof val === 'number' ? val : val[0]
                      setSliderValues((prev) => ({ ...prev, [it.name]: num }))
                    }}
                    onChangeCommitted={(val) => {
                      const num = typeof val === 'number' ? val : val[0]
                      // Convert percentage (0-100) to decimal (0-1) for token storage
                      const decimalValue = num / 100
                      // Update store and CSS variables
                      updateToken(it.name, decimalValue)
                      // Also update override for backwards compatibility
                      setOverride(it.name, decimalValue)
                      // Clear local slider value so it reads from store
                      setSliderValues((prev) => {
                        const next = { ...prev }
                        delete next[it.name]
                        return next
                      })
                    }}
                    min={0}
                    max={100}
                    step={1}
                    disabled={isDisabled}
                    layer="layer-1"
                    layout="stacked"
                    showInput={true}
                    showValueLabel={false}
                    valueLabel={(val: number) => `${Math.round(val)}%`}
                    showMinMaxLabels={false}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
