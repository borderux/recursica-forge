import React, { useMemo, useState, useEffect } from 'react'
import { useVars } from '../../vars/VarsContext'
import tokensImport from '../../../../recursica_tokens.json'
import { Slider } from '../../../components/adapters/Slider'
import { ResetButton } from '../../../components/shared/ResetButton'
import { Switch } from '../../../components/adapters/Switch'
import { genericLayerText } from '../../../core/css/cssVarBuilder'
import { tokenSize } from '../../../core/css/cssVarBuilder'
import { readCssVarNumber } from '../../../core/css/readCssVar'
import { useCssVarsRevision } from '../../../components/hooks/useCssVar'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { isJsonObject, objectAt, type JsonValue } from '../../../core/types/json'

export default function SizeTokens() {
  const { updateToken } = useVars()

  // Original values from the static JSON import (for reset)
  const originalValues = useMemo(() => {
    const map: Record<string, number> = {}
    const tokensDoc: JsonValue = tokensImport
    const src =
      objectAt(tokensDoc, 'tokens', 'sizes') ?? objectAt(tokensDoc, 'tokens', 'size') ?? {}
    Object.keys(src)
      .filter((k) => !k.startsWith('$') && !k.startsWith('elevation-'))
      .forEach((k) => {
        const raw = objectAt(src, k)?.$value
        const v = isJsonObject(raw) && typeof raw.value !== 'undefined' ? raw.value : raw
        const num = typeof v === 'number' ? v : Number(v)
        if (Number.isFinite(num)) map[k] = num
      })
    return map
  }, [])

  // Token keys in their original order
  const tokenKeys = useMemo(() => {
    const tokensDoc: JsonValue = tokensImport
    const src =
      objectAt(tokensDoc, 'tokens', 'sizes') ?? objectAt(tokensDoc, 'tokens', 'size') ?? {}
    return Object.keys(src).filter((k) => !k.startsWith('$') && !k.startsWith('elevation-'))
  }, [])

  // Read current values from CSS variables
  const readAllFromCss = (): Record<string, number> => {
    const map: Record<string, number> = {}
    tokenKeys.forEach((k) => {
      map[k] = readCssVarNumber(tokenSize(k), originalValues[k] ?? 0)
    })
    return map
  }

  // Re-render on CSS var changes (e.g. after reset or recompute) so the values below stay current
  useCssVarsRevision()
  const values = readAllFromCss()

  const [scaleByDefault, setScaleByDefault] = useState(true)

  // Listen for the randomizer event to disable auto-scaling
  useEffect(() => {
    const disableScaleHandler = () => {
      setScaleByDefault(false)
    }
    window.addEventListener('disableAutoScale', disableScaleHandler)
    return () => window.removeEventListener('disableAutoScale', disableScaleHandler)
  }, [])

  // Local state to track slider values during drag, so dragging does not write CSS vars
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({})
  const clearSliderValue = (key: string) => {
    setSliderValues((prev) => {
      const copy = { ...prev }
      delete copy[key]
      return copy
    })
  }

  function parseMultiplier(raw: string): number {
    if (raw === 'default') return 1
    if (raw === 'none') return 0
    const cleaned = raw.replace(/-/g, '.').replace(/x/g, '')
    const n = parseFloat(cleaned)
    return Number.isFinite(n) ? n : 1
  }

  // Write a size value to the CSS var (and delta)
  const writeSizeCssVar = (key: string, num: number) => {
    updateCssVar(tokenSize(key), `${num}px`)
    updateToken(`sizes/${key}`, num)
  }

  const handleReset = () => {
    setSliderValues({})
    // Restore all sizes to original JSON values
    Object.keys(originalValues).forEach((key) => {
      writeSizeCssVar(key, originalValues[key])
    })
  }

  return (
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
          Size
        </h2>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--recursica_brand_dimensions_general_md)',
          }}
        >
          <ResetButton onReset={() => handleReset()} layer="layer-0" />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--recursica_brand_dimensions_general_sm)',
            }}
          >
            <span
              style={{
                fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                color: `var(${genericLayerText(0, 'color')})`,
                opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
              }}
            >
              Auto scale
            </span>
            <Switch
              checked={scaleByDefault}
              onChange={(checked) => {
                setScaleByDefault(checked)
                if (checked) {
                  // When enabling auto-scale, recalculate all scaled sizes from the current default
                  const defaultValue = values['default'] ?? originalValues['default'] ?? 0
                  tokenKeys.forEach((key) => {
                    if (key !== 'none' && key !== 'default') {
                      const mul = parseMultiplier(key)
                      const computed = Math.round(defaultValue * mul)
                      writeSizeCssVar(key, computed)
                    }
                  })
                }
              }}
              layer="layer-0"
            />
          </div>
        </div>
      </div>

      {/* Rows */}
      <div style={{ display: 'grid', gap: 'var(--recursica_brand_dimensions_general_sm)' }}>
        {tokenKeys.map((rawKey) => {
          const label =
            rawKey === 'default' || rawKey === 'none'
              ? rawKey.charAt(0).toUpperCase() + rawKey.slice(1)
              : rawKey
          const isNone = rawKey === 'none'
          const isDefault = rawKey === 'default'

          // Get current default value (may be from slider during drag)
          const defaultSliderValue = sliderValues['default']
          const effectiveDefault =
            scaleByDefault && isDefault && defaultSliderValue !== undefined
              ? defaultSliderValue
              : (values['default'] ?? originalValues['default'] ?? 0)
          const currentDefault = Number(effectiveDefault)
          const mul = parseMultiplier(rawKey)
          const computed = Math.round(currentDefault * mul)

          // Determine displayed value
          const current: number = isNone
            ? 0
            : scaleByDefault && !isDefault
              ? computed
              : (sliderValues[rawKey] ?? values[rawKey] ?? originalValues[rawKey] ?? 0)

          const disabled = isNone || (scaleByDefault && !isDefault)

          return (
            <div
              key={rawKey}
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
                htmlFor={`size/${rawKey}`}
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
                  value={Number(current)}
                  onChange={(val) => {
                    const next = typeof val === 'number' ? val : val[0]
                    if (isDefault || !scaleByDefault) {
                      // Update local slider state only — no CSS write during drag prevents cssVarsUpdated race
                      setSliderValues((prev) => ({ ...prev, [rawKey]: next }))
                    }
                  }}
                  onChangeCommitted={(val) => {
                    const next = typeof val === 'number' ? val : val[0]
                    if (scaleByDefault && isDefault) {
                      // Commit default: update default + all scaled sizes
                      writeSizeCssVar(rawKey, next)
                      tokenKeys.forEach((key) => {
                        if (key !== 'none' && key !== 'default') {
                          const m = parseMultiplier(key)
                          const c = Math.round(next * m)
                          writeSizeCssVar(key, c)
                        }
                      })
                      clearSliderValue(rawKey)
                    } else if (!scaleByDefault) {
                      // Write to CSS once on commit, then drop the drag state
                      writeSizeCssVar(rawKey, next)
                      clearSliderValue(rawKey)
                    }
                  }}
                  min={0}
                  max={100}
                  step={1}
                  disabled={disabled}
                  layer="layer-1"
                  layout="stacked"
                  showInput={true}
                  showValueLabel={false}
                  valueLabel={(val: number) => `${Math.round(val)}px`}
                  showMinMaxLabels={false}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
