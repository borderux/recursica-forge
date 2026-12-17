import { useMemo } from 'react'
import { useVars } from '../../vars/VarsContext'
import { Slider } from '../../../components/adapters/Slider'
import { Label } from '../../../components/adapters/Label'
import { genericLayerProperty } from '../../../core/css/cssVarBuilder'
import { objectAt } from '../../../core/types/json'

export default function FontWeightTokens() {
  const { tokens: tokensJson, updateToken } = useVars()
  const flattened = useMemo(() => {
    const list: Array<{ name: string; value: number }> = []
    const src = objectAt(tokensJson, 'tokens', 'font', 'weight') ?? {}
    Object.keys(src).forEach((k) => {
      const v = objectAt(src, k)?.$value
      const num = typeof v === 'number' ? v : Number(v)
      if (Number.isFinite(num)) list.push({ name: `font/weight/${k}`, value: num })
    })
    return list
  }, [tokensJson])

  const items = useMemo(() => {
    // Read directly from tokensJson - no local state needed since updateToken updates tokens directly
    // Sort once by a stable order (token name, not value) to prevent React from reordering inputs
    const order = [
      'thin',
      'extra-light',
      'light',
      'regular',
      'medium',
      'semi-bold',
      'bold',
      'extra-bold',
      'black',
    ]
    const weight = (n: string) => {
      const key = n.replace('font/weight/', '')
      const idx = order.indexOf(key)
      return idx === -1 ? Number.POSITIVE_INFINITY : idx
    }
    // Create a sorted copy once - this order won't change when values update
    return [...flattened].sort((a, b) => weight(a.name) - weight(b.name))
  }, [flattened])

  const toTitle = (s: string) =>
    (s || '')
      .replace(/[-_/]+/g, ' ')
      .replace(/\b\w/g, (m) => m.toUpperCase())
      .trim()

  return (
    <section
      data-recursica-layer="0"
      style={{
        background: `var(${genericLayerProperty(0, 'surface')})`,
        border: `1px solid var(${genericLayerProperty(0, 'border-color')})`,
        borderRadius: `var(--recursica_brand_dimensions_border-radii_xl)`,
        padding: `var(${genericLayerProperty(0, 'padding')})`,
      }}
    >
      <div style={{ fontWeight: 600, marginBottom: 8 }}>Font Weight</div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr minmax(0, 300px) 80px',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {items.map((it) => {
          const label = toTitle(it.name.replace('font/weight/', ''))
          const current = Number(it.value)
          return (
            <div key={it.name} style={{ marginBottom: 12 }}>
              <Slider
                value={current}
                onChange={(val: number | [number, number]) => {
                  updateToken(it.name, typeof val === 'number' ? val : val[0])
                }}
                min={100}
                max={900}
                step={50}
                layer="layer-1"
                layout="stacked"
                showInput={false}
                showValueLabel={true}
                valueLabel={(val: number) => String(Math.round(val))}
                showMinMaxLabels={false}
                label={
                  <Label layer="layer-1" layout="stacked">
                    {label}
                  </Label>
                }
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}
