import { useState, useEffect } from 'react'
import FontSizeTokens from './FontSizeTokens'
import FontLetterSpacingTokens from './FontLetterSpacingTokens'
import FontLineHeightTokens from './FontLineHeightTokens'
import { useVars } from '../../vars/VarsContext'
import { ResetButton } from '../../../components/shared/ResetButton'
import { Switch } from '../../../components/adapters/Switch'
import { Tabs } from '../../../components/adapters/Tabs'
import { readOverrides, writeOverrides, type TokenOverrides } from '../../theme/tokenOverrides'
import tokensImport from '../../../../recursica_tokens.json'
import { genericLayerProperty, genericLayerText } from '../../../core/css/cssVarBuilder'
import { isJsonObject, objectAt, type JsonValue } from '../../../core/types/json'

export default function FontPropertiesTokens() {
  const { updateToken } = useVars()
  const [activeTab, setActiveTab] = useState<'size' | 'letter-spacing' | 'line-height'>('size')
  const [autoScaleSize, setAutoScaleSize] = useState(false)
  const [autoScaleLetterSpacing, setAutoScaleLetterSpacing] = useState(false)
  const [autoScaleLineHeight, setAutoScaleLineHeight] = useState(false)

  // Listen for the randomizer event to gracefully toggle off structural scaling
  useEffect(() => {
    const disableScaleHandler = () => {
      setAutoScaleSize(false)
      setAutoScaleLetterSpacing(false)
      setAutoScaleLineHeight(false)
    }
    window.addEventListener('disableAutoScale', disableScaleHandler)
    return () => window.removeEventListener('disableAutoScale', disableScaleHandler)
  }, [])

  const handleReset = () => {
    // Reset font token values based on active tab
    try {
      const tokensDoc: JsonValue = tokensImport
      const fontRoot = objectAt(tokensDoc, 'tokens', 'font') ?? objectAt(tokensDoc, 'font') ?? {}

      if (activeTab === 'size') {
        // Reset all font size tokens to defaults
        const sizes = objectAt(fontRoot, 'sizes') ?? objectAt(fontRoot, 'size') ?? {}
        Object.keys(sizes)
          .filter((k) => !k.startsWith('$'))
          .forEach((k) => {
            const val = objectAt(sizes, k)?.$value
            const num =
              typeof val === 'number'
                ? val
                : isJsonObject(val) && typeof val.value === 'number'
                  ? val.value
                  : Number(val)
            if (Number.isFinite(num)) {
              updateToken(`font/size/${k}`, num)
            }
          })
      } else if (activeTab === 'letter-spacing') {
        // Reset all font letter spacing tokens to defaults
        const letterSpacings =
          objectAt(fontRoot, 'letter-spacings') ?? objectAt(fontRoot, 'letter-spacing') ?? {}
        Object.keys(letterSpacings)
          .filter((k) => !k.startsWith('$'))
          .forEach((k) => {
            const val = objectAt(letterSpacings, k)?.$value
            const raw =
              isJsonObject(val) && Object.prototype.hasOwnProperty.call(val, 'value')
                ? val.value
                : val
            const num = typeof raw === 'number' ? raw : Number(raw)
            if (Number.isFinite(num)) {
              updateToken(`font/letter-spacing/${k}`, num === 0 ? '0' : num)
            }
          })
      } else if (activeTab === 'line-height') {
        // Reset all font line height tokens to defaults
        const lineHeights =
          objectAt(fontRoot, 'line-heights') ?? objectAt(fontRoot, 'line-height') ?? {}
        Object.keys(lineHeights)
          .filter((k) => !k.startsWith('$'))
          .forEach((k) => {
            const val = objectAt(lineHeights, k)?.$value
            const raw =
              isJsonObject(val) && Object.prototype.hasOwnProperty.call(val, 'value')
                ? val.value
                : val
            const num = typeof raw === 'number' ? raw : Number(raw)
            if (Number.isFinite(num)) {
              updateToken(`font/line-height/${k}`, num)
            }
          })
      }
    } catch (error) {
      console.error('Failed to reset font tokens:', error)
    }

    // Remove all font/typeface overrides that aren't in the original JSON
    const all = readOverrides()
    const updated: TokenOverrides = {}

    // Keep all non-font/typeface overrides
    Object.keys(all).forEach((k) => {
      if (!k.startsWith('font/typeface/')) {
        updated[k] = all[k]
      }
    })

    writeOverrides(updated)

    // Dispatch event with reset flag to trigger FontFamiliesTokens to rebuild
    window.dispatchEvent(
      new CustomEvent('tokenOverridesChanged', { detail: { all: updated, reset: true } }),
    )
  }

  return (
    <div
      data-recursica-layer="0"
      style={{
        background: `var(${genericLayerProperty(0, 'surface')})`,
        border: `1px solid var(${genericLayerProperty(0, 'border-color')})`,
        borderRadius: 'var(--recursica_brand_dimensions_border-radii_xl)',
        padding: 0,
      }}
    >
      <Tabs
        value={activeTab}
        variant="pills"
        layer="layer-0"
        onChange={(value) =>
          setActiveTab((value as 'size' | 'letter-spacing' | 'line-height') || 'size')
        }
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 350px',
            alignItems: 'center',
            gap: 0,
            paddingTop: 'var(--recursica_brand_dimensions_gutters_vertical)',
            paddingBottom: 'var(--recursica_brand_dimensions_gutters_vertical)',
            paddingLeft: 'var(--recursica_brand_dimensions_gutters_horizontal)',
            paddingRight: 'var(--recursica_brand_dimensions_gutters_horizontal)',
            borderBottom: `1px solid var(${genericLayerProperty(0, 'border-color')})`,
          }}
        >
          <Tabs.List>
            <Tabs.Tab value="size">Font size</Tabs.Tab>
            <Tabs.Tab value="letter-spacing">Letter spacing</Tabs.Tab>
            <Tabs.Tab value="line-height">Line height</Tabs.Tab>
          </Tabs.List>
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 'var(--recursica_brand_dimensions_general_default)',
            }}
          >
            <ResetButton onReset={() => handleReset()} layer="layer-0" />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--recursica_brand_dimensions_general_default)',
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
                checked={
                  activeTab === 'size'
                    ? autoScaleSize
                    : activeTab === 'letter-spacing'
                      ? autoScaleLetterSpacing
                      : autoScaleLineHeight
                }
                onChange={(checked) => {
                  if (activeTab === 'size') {
                    setAutoScaleSize(checked)
                  } else if (activeTab === 'letter-spacing') {
                    setAutoScaleLetterSpacing(checked)
                  } else {
                    setAutoScaleLineHeight(checked)
                  }
                }}
                layer="layer-0"
              />
            </div>
          </div>
        </div>
        <Tabs.Panel value="size">
          <FontSizeTokens autoScale={autoScaleSize} />
        </Tabs.Panel>
        <Tabs.Panel value="letter-spacing">
          <FontLetterSpacingTokens autoScale={autoScaleLetterSpacing} />
        </Tabs.Panel>
        <Tabs.Panel value="line-height">
          <FontLineHeightTokens autoScale={autoScaleLineHeight} />
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
