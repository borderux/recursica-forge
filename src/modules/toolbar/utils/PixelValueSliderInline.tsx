import { useCallback } from 'react'
import { readCssVar, readCssVarResolved } from '../../../core/css/readCssVar'
import { useCssVarsRevision } from '../../../components/hooks/useCssVar'
import { updateCssVar } from '../../../core/css/updateCssVar'
import { Slider } from '../../../components/adapters/Slider'
import { Label } from '../../../components/adapters/Label'

interface PixelValueSliderInlineProps {
  targetCssVar: string
  label: string
  minPixelValue?: number
  maxPixelValue?: number
}

export default function PixelValueSliderInline({
  targetCssVar,
  label,
  minPixelValue = 0,
  maxPixelValue = 20,
}: PixelValueSliderInlineProps) {
  useCssVarsRevision()
  const valueMatch = (
    readCssVarResolved(targetCssVar) ||
    readCssVar(targetCssVar) ||
    `${minPixelValue}px`
  ).match(/^(-?\d+(?:\.\d+)?)px$/i)
  const value = valueMatch
    ? Math.max(minPixelValue, Math.min(maxPixelValue, parseFloat(valueMatch[1])))
    : minPixelValue

  const updateCssVars = useCallback(
    (clampedValue: number) => {
      updateCssVar(targetCssVar, `${clampedValue}px`)

      window.dispatchEvent(
        new CustomEvent('cssVarsUpdated', {
          detail: { cssVars: [targetCssVar] },
        }),
      )
    },
    [targetCssVar],
  )

  const handleChange = (newValue: number | [number, number]) => {
    const numValue = typeof newValue === 'number' ? newValue : newValue[0]
    const clampedValue = Math.max(minPixelValue, Math.min(maxPixelValue, numValue))
    document.documentElement.style.setProperty(targetCssVar, `${clampedValue}px`)
  }

  const handleChangeCommitted = (newValue: number | [number, number]) => {
    const numValue = typeof newValue === 'number' ? newValue : newValue[0]
    const clampedValue = Math.max(minPixelValue, Math.min(maxPixelValue, numValue))
    document.documentElement.style.setProperty(targetCssVar, `${clampedValue}px`)
    updateCssVars(clampedValue)
  }

  const getValueLabel = useCallback((val: number) => {
    return `${Math.round(val)}px`
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
      <Label size="small" htmlFor={targetCssVar}>
        {label}
      </Label>
      <div style={{ padding: '0 8px' }}>
        <Slider
          value={value}
          onChange={handleChange}
          onChangeCommitted={handleChangeCommitted}
          min={minPixelValue}
          max={maxPixelValue}
          step={1}
          valueLabel={getValueLabel}
        />
      </div>
    </div>
  )
}
