import { useThemeMode } from '../../../theme/ThemeModeContext'
import { getVarsStore } from '../../../../core/store/varsStore'
/**
 * WidthGroupToolbar Component
 *
 * A reusable toolbar for editing width properties (min-width, max-width, optional min-height)
 * for component width groups.
 */

import { useMemo, useState, useEffect, useCallback } from 'react'
import { ComponentProp, parseComponentStructure } from '../../utils/componentToolbarUtils'
import { readCssVar, readCssVarResolved } from '../../../../core/css/readCssVar'
import { updateCssVar } from '../../../../core/css/updateCssVar'
import { Slider } from '../../../../components/adapters/Slider'
import { Label } from '../../../../components/adapters/Label'
import { useGlobalRefControl } from '../../../../core/css/globalRefInterceptor'
import { useVars } from '../../../vars/VarsContext'
import type { ToolbarPropConfig } from '../../utils/loadToolbarConfig'
import './WidthGroupToolbar.css'

interface WidthGroupToolbarProps {
  componentName: string
  prop: ComponentProp // The parent "width" prop
  selectedVariants: Record<string, string>
  selectedLayer: string
  groupedPropsConfig?: Record<string, ToolbarPropConfig> // Config for grouped props with visibility
  config?: {
    includeHeight?: boolean // Whether to include min-height control
    includeMaxHeight?: boolean // Whether to include max-height control
    propNameMapping?: {
      min?: string // default: "min-width"
      max?: string // default: "max-width"
      height?: string // default: "min-height"
      maxHeight?: string // default: "max-height"
    }
  }
  onClose?: () => void
}

export default function WidthGroupToolbar({
  componentName,
  prop,
  selectedVariants,
  selectedLayer,
  groupedPropsConfig,
  config = {},
  onClose,
}: WidthGroupToolbarProps) {
  const { includeHeight = false, includeMaxHeight = false, propNameMapping = {} } = config

  const minWidthPropName = propNameMapping.min || 'min-width'
  const maxWidthPropName = propNameMapping.max || 'max-width'
  const minHeightPropName = propNameMapping.height || 'min-height'
  const maxHeightPropName = propNameMapping.maxHeight || 'max-height'

  // Find width-related props from component structure
  const { mode } = useThemeMode()
  const structure = useMemo(() => parseComponentStructure(componentName), [componentName, mode])

  // Find the prop for a width/height axis. When a prop exists at multiple nesting depths (e.g.
  // Button's min-width lives at both `variants.sizes.<size>` and the deeper, content-nested
  // `variants.content.<content>.variants.sizes.<size>` that the component actually renders),
  // prefer the candidate whose path matches the most selected variant values — otherwise edits
  // land on the base prop nothing reads.
  const findDimensionProp = (propName: string) => {
    const candidates = structure.props.filter((p) => {
      if (p.name.toLowerCase() !== propName.toLowerCase()) return false
      if (p.isVariantSpecific && p.variantProp) {
        const selectedVariant = selectedVariants[p.variantProp]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      return true
    })
    if (candidates.length <= 1) return candidates[0]
    const specificity = (p: (typeof candidates)[number]) =>
      Object.values(selectedVariants).filter((v) => v && p.path.includes(v)).length
    return [...candidates].sort((a, b) => specificity(b) - specificity(a))[0]
  }

  const minWidthProp = useMemo(
    () => findDimensionProp(minWidthPropName),
    [structure, minWidthPropName, selectedVariants],
  )

  const maxWidthProp = useMemo(
    () => findDimensionProp(maxWidthPropName),
    [structure, maxWidthPropName, selectedVariants],
  )

  const minHeightProp = useMemo(
    () => (includeHeight ? findDimensionProp(minHeightPropName) : undefined),
    [structure, minHeightPropName, includeHeight, selectedVariants],
  )

  const maxHeightProp = useMemo(
    () => (includeMaxHeight ? findDimensionProp(maxHeightPropName) : undefined),
    [structure, maxHeightPropName, includeMaxHeight, selectedVariants],
  )

  // Get CSS variables
  const minWidthVar = minWidthProp?.cssVar || ''
  const maxWidthVar = maxWidthProp?.cssVar || ''
  const minHeightVar = minHeightProp?.cssVar || ''
  const maxHeightVar = maxHeightProp?.cssVar || ''

  const minWidthRange = getWidthSliderRange('min-width', componentName)
  const maxWidthRange = getWidthSliderRange('max-width', componentName)
  const minHeightRange = getWidthSliderRange('min-height', componentName)
  const maxHeightConfig = groupedPropsConfig?.['max-height']
  const maxHeightRange = maxHeightConfig?.range
    ? { min: maxHeightConfig.range[0], max: maxHeightConfig.range[1] }
    : getWidthSliderRange('max-height', componentName)

  // Each slider is keyed by its CSS variable, so it starts over from that variable's value when
  // the selected variant points it at a different one.
  return (
    <div className="width-group-toolbar">
      {minWidthVar && (
        <div className="width-group-control">
          <DimensionSlider
            key={minWidthVar}
            cssVar={minWidthVar}
            min={minWidthRange.min}
            max={minWidthRange.max}
            step={1}
            label="Min width"
          />
        </div>
      )}
      {maxWidthVar && (
        <div className="width-group-control">
          <DimensionSlider
            key={maxWidthVar}
            cssVar={maxWidthVar}
            min={maxWidthRange.min}
            max={maxWidthRange.max}
            step={1}
            label="Max width"
          />
        </div>
      )}
      {includeHeight && minHeightVar && (
        <div className="width-group-control">
          <DimensionSlider
            key={minHeightVar}
            cssVar={minHeightVar}
            min={minHeightRange.min}
            max={minHeightRange.max}
            step={1}
            label="Min height"
          />
        </div>
      )}
      {includeMaxHeight && maxHeightVar && (
        <div className="width-group-control">
          <DimensionSlider
            key={maxHeightVar}
            cssVar={maxHeightVar}
            min={maxHeightRange.min}
            max={maxHeightRange.max}
            step={maxHeightConfig?.step || 10}
            label="Max height"
          />
        </div>
      )}
    </div>
  )
}

interface DimensionSliderProps {
  cssVar: string
  min: number
  max: number
  step: number
  label: string
}

function DimensionSlider({ cssVar, min, max, step, label }: DimensionSliderProps) {
  const { uikit } = useVars()
  const globalRef = useGlobalRefControl(cssVar, uikit)

  const [value, setValue] = useState(() => {
    const currentValue = readCssVar(cssVar)
    const resolvedValue = readCssVarResolved(cssVar)
    const valueStr = resolvedValue || currentValue || '0px'
    const match = valueStr.match(/^(-?\d+(?:\.\d+)?)px$/i)
    return match ? Math.max(min, Math.min(max, parseFloat(match[1]))) : min
  })

  useEffect(() => {
    const handleUpdate = () => {
      const currentValue = readCssVar(cssVar)
      const resolvedValue = readCssVarResolved(cssVar)
      const valueStr = resolvedValue || currentValue || '0px'
      const match = valueStr.match(/^(-?\d+(?:\.\d+)?)px$/i)
      if (match) {
        setValue(Math.max(min, Math.min(max, parseFloat(match[1]))))
      }
    }
    window.addEventListener('cssVarsUpdated', handleUpdate)
    window.addEventListener('cssVarsReset', handleUpdate)
    return () => {
      window.removeEventListener('cssVarsUpdated', handleUpdate)
      window.removeEventListener('cssVarsReset', handleUpdate)
    }
  }, [cssVar, min, max])

  const handleChange = useCallback(
    (val: number | [number, number]) => {
      const numValue = typeof val === 'number' ? val : val[0]
      const clampedValue = Math.max(min, Math.min(max, Math.round(numValue)))
      setValue(clampedValue)
      document.documentElement.style.setProperty(cssVar, `${clampedValue}px`)
    },
    [cssVar, min, max],
  )

  const handleChangeCommitted = useCallback(
    (val: number | [number, number]) => {
      const numValue = typeof val === 'number' ? val : val[0]
      const clampedValue = Math.max(min, Math.min(max, Math.round(numValue)))
      setValue(clampedValue)
      updateCssVar(cssVar, `${clampedValue}px`)
      window.dispatchEvent(
        new CustomEvent('cssVarsUpdated', {
          detail: { cssVars: [cssVar] },
        }),
      )
    },
    [cssVar, min, max],
  )

  return (
    <Slider
      value={value}
      onChange={handleChange}
      onChangeCommitted={handleChangeCommitted}
      min={min}
      max={max}
      step={step}
      layer="layer-1"
      layout="stacked"
      showInput={false}
      showValueLabel={true}
      valueLabel={(val) => `${Math.round(val)}px`}
      minLabel={`${min}px`}
      maxLabel={`${max}px`}
      showMinMaxLabels={false}
      disabled={globalRef.isAttached}
      label={
        <Label
          layer="layer-1"
          layout="stacked"
          editIcon={globalRef.editIcon}
          onEditIconClick={globalRef.handleGlobeClick}
          editIconTitle={globalRef.editIconTitle}
        >
          {label}
        </Label>
      }
    />
  )
}

// Slider range for a width/height prop, by component.
function getWidthSliderRange(propName: string, compName: string): { min: number; max: number } {
  const compNameLower = compName.toLowerCase().replace(/\s+/g, '-')
  const propNameLower = propName.toLowerCase()

  // Component-specific ranges
  if (compNameLower === 'accordion') {
    if (propNameLower === 'min-width') return { min: 20, max: 200 }
    if (propNameLower === 'max-width') return { min: 100, max: 1500 }
  } else if (compNameLower === 'chip') {
    if (propNameLower === 'min-width') return { min: 50, max: 500 }
    if (propNameLower === 'max-width') return { min: 200, max: 1000 }
  } else if (compNameLower === 'button') {
    if (propNameLower === 'min-width') return { min: 50, max: 500 }
    if (propNameLower === 'max-width') return { min: 200, max: 1000 }
  } else if (compNameLower === 'menu') {
    if (propNameLower === 'min-width') return { min: 50, max: 500 }
    if (propNameLower === 'max-width') return { min: 200, max: 1000 }
  } else if (compNameLower === 'menu-item') {
    if (propNameLower === 'min-width') return { min: 50, max: 500 }
    if (propNameLower === 'max-width') return { min: 200, max: 1000 }
  } else if (compNameLower === 'panel') {
    if (propNameLower === 'min-width') return { min: 100, max: 800 }
    if (propNameLower === 'max-width') return { min: 200, max: 2000 }
  } else if (compNameLower === 'toast') {
    if (propNameLower === 'min-width') return { min: 200, max: 800 }
    if (propNameLower === 'max-width') return { min: 400, max: 1200 }
    if (propNameLower === 'min-height') return { min: 40, max: 200 }
  } else if (compNameLower === 'read-only-field') {
    if (propNameLower === 'min-height') return { min: 32, max: 200 }
  }

  // Default ranges
  if (propNameLower === 'min-width') return { min: 50, max: 500 }
  if (propNameLower === 'max-width') return { min: 200, max: 1000 }
  if (propNameLower === 'min-height') return { min: 40, max: 200 }
  if (propNameLower === 'max-height') return { min: 200, max: 1000 }

  return { min: 0, max: 1000 }
}
