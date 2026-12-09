/**
 * BorderGroupToolbar Component
 *
 * A reusable toolbar for editing border properties (border-size, border-radius, optional border-color)
 * for component border groups.
 */

import { useMemo, useState, useEffect, useCallback } from 'react'
import { readCssVar, readCssVarResolved, isVarInChain } from '../../../../core/css/readCssVar'
import { updateCssVar } from '../../../../core/css/updateCssVar'
import { useVars } from '../../../vars/VarsContext'
import { useThemeMode } from '../../../theme/ThemeModeContext'
import { useGlobalRefControl } from '../../../../core/css/globalRefInterceptor'
import { ComponentProp, parseComponentStructure } from '../../utils/componentToolbarUtils'
import { buildComponentCssVarPath } from '../../../../components/utils/cssVarNames'
import { Slider } from '../../../../components/adapters/Slider'
import { Label } from '../../../../components/adapters/Label'
import { Dropdown } from '../../../../components/adapters/Dropdown'
import { useCssVar } from '../../../../components/hooks/useCssVar'
import { toSentenceCase } from '../../utils/componentToolbarUtils'
import { iconNameToReactComponent } from '../../../components/iconUtils'
import PaletteColorControl from '../../../forms/PaletteColorControl'
import BrandBorderRadiusSlider from '../../utils/BrandBorderRadiusSlider'
import type { ToolbarPropConfig } from '../../utils/loadToolbarConfig'
import './BorderGroupToolbar.css'

// Helper function to resolve CSS variables for a prop based on selected variants
// This ensures correct resolution for variant-specific props (like Avatar with nested variants)
function getCssVarsForProp(
  propToCheck: ComponentProp,
  componentName: string,
  selectedVariants: Record<string, string>,
  selectedLayer: string,
  uikit: any,
): string[] {
  const structure = parseComponentStructure(componentName, uikit)

  // Find matching prop based on selected variants and layer
  const matchingProp = structure.props.find((p) => {
    if (p.name !== propToCheck.name || p.category !== propToCheck.category) {
      return false
    }

    // Check variant matching for all components generically
    if (p.isVariantSpecific && p.variantProp) {
      const selectedVariant = selectedVariants[p.variantProp]
      if (selectedVariant) {
        const variantInPath = p.path.find((pathPart) => pathPart === selectedVariant)
        if (!variantInPath) return false
      } else {
        // If no variant selected but prop is variant-specific, try to match default state
        if (
          (componentName.toLowerCase() === 'text-field' ||
            componentName.toLowerCase() === 'number-input') &&
          p.variantProp === 'states'
        ) {
          if (!p.path.includes('default')) return false
        } else {
          return false
        }
      }
    }

    // Also check propToCheck's variant requirements
    if (propToCheck.isVariantSpecific && propToCheck.variantProp) {
      const selectedVariant = selectedVariants[propToCheck.variantProp]
      if (selectedVariant) {
        const variantInPath = p.path.find((pathPart) => pathPart === selectedVariant)
        if (!variantInPath) return false
      } else {
        if (
          (componentName.toLowerCase() === 'text-field' ||
            componentName.toLowerCase() === 'number-input') &&
          propToCheck.variantProp === 'states'
        ) {
          if (!p.path.includes('default')) return false
        } else {
          return false
        }
      }
    }

    // Check layer matching for ANY prop that has layer-X in its path (not just colors)
    // This ensures Card borders (size category under borders.layer-X) are also filtered
    const layerInPath = p.path.find((pathPart) => pathPart.startsWith('layer-'))
    if (layerInPath) {
      if (layerInPath !== selectedLayer) return false
    }

    return true
  })

  return matchingProp ? [matchingProp.cssVar] : [propToCheck.cssVar]
}

interface BorderGroupToolbarProps {
  componentName: string
  prop: ComponentProp // The parent "border" prop
  selectedVariants: Record<string, string>
  selectedLayer: string
  groupedPropsConfig?: Record<string, ToolbarPropConfig> // Config for grouped props with visibility
  config?: {
    includeColor?: boolean // Whether to include border-color control
    propNameMapping?: {
      size?: string // default: "border-size"
      radius?: string // default: "border-radius"
      color?: string // default: "border-color"
      style?: string // default: "border-style"
    }
  }
  onClose?: () => void
}

export default function BorderGroupToolbar({
  componentName,
  prop,
  selectedVariants,
  selectedLayer,
  groupedPropsConfig,
  config = {},
  onClose,
}: BorderGroupToolbarProps) {
  const { mode } = useThemeMode()
  const { tokens, uikit } = useVars()

  const { includeColor = false, propNameMapping = {} } = config

  const sizePropName = propNameMapping.size || 'border-size'
  const radiusPropName = propNameMapping.radius || 'border-radius'
  const colorPropName = propNameMapping.color || 'border-color'
  const stylePropName = propNameMapping.style || 'border-style'

  // Parse structure from the live uikit so custom variant names are included.
  // uikit is a reactive dep — the memo recomputes after reset or variant changes.
  const structure = useMemo(
    () => parseComponentStructure(componentName, uikit),
    [componentName, uikit, mode],
  )

  const borderSizeProp = useMemo(() => {
    return structure.props.find((p) => {
      if (p.name.toLowerCase() !== sizePropName.toLowerCase()) return false
      // Match variant if prop is variant-specific (works for all components including Avatar with types)
      if (p.isVariantSpecific && p.variantProp) {
        const selectedVariant = selectedVariants[p.variantProp]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      // Match layer for ANY prop that has layer-X in its path (not just colors)
      const layerInPath = p.path.find((pathPart) => pathPart.startsWith('layer-'))
      if (layerInPath && layerInPath !== selectedLayer) return false
      return true
    })
  }, [structure, sizePropName, selectedVariants, selectedLayer, componentName])

  const borderRadiusProp = useMemo(() => {
    return structure.props.find((p) => {
      if (p.name.toLowerCase() !== radiusPropName.toLowerCase()) return false
      // Match variant if prop is variant-specific (works for all components including Avatar with types)
      if (p.isVariantSpecific && p.variantProp) {
        const selectedVariant = selectedVariants[p.variantProp]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      // Match layer for ANY prop that has layer-X in its path
      const layerInPath = p.path.find((pathPart) => pathPart.startsWith('layer-'))
      if (layerInPath && layerInPath !== selectedLayer) return false
      return true
    })
  }, [structure, radiusPropName, selectedVariants, selectedLayer, componentName])

  const borderStyleProp = useMemo(() => {
    return structure.props.find((p) => {
      if (p.name.toLowerCase() !== stylePropName.toLowerCase()) return false
      if (p.isVariantSpecific && p.variantProp) {
        const selectedVariant = selectedVariants[p.variantProp]
        if (!selectedVariant) return false
        if (!p.path.includes(selectedVariant)) return false
      }
      return true
    })
  }, [structure, stylePropName, selectedVariants])

  const borderColorProp = useMemo(() => {
    if (!includeColor) return undefined
    // Check for "border-color" prop name (standardized name)
    // Also accept "border" for backward compatibility
    return structure.props.find((p) => {
      const propNameLower = p.name.toLowerCase()
      // Accept "border-color" (standard) or "border" (legacy)
      if (
        propNameLower !== colorPropName.toLowerCase() &&
        propNameLower !== 'border-color' &&
        propNameLower !== 'border'
      ) {
        return false
      }
      if (p.category !== 'colors' && p.type !== 'color') return false

      // Handle variant-specific props for all components generically
      if (p.isVariantSpecific && p.variantProp) {
        const selectedVariant = selectedVariants[p.variantProp]
        if (selectedVariant) {
          if (!p.path.includes(selectedVariant)) return false
        } else {
          if (
            (componentName.toLowerCase() === 'text-field' ||
              componentName.toLowerCase() === 'number-input') &&
            p.variantProp === 'states'
          ) {
            if (!p.path.includes('default')) return false
          } else {
            return false
          }
        }
      }

      const layerInPath = p.path.find((pathPart) => pathPart.startsWith('layer-'))
      if (layerInPath && layerInPath !== selectedLayer) return false
      return true
    })
  }, [structure, colorPropName, includeColor, selectedVariants, selectedLayer, componentName])

  // Get CSS variables
  // Use getCssVarsForProp to ensure correct resolution for variant-specific props (like Button border-size, Avatar border-color)
  const borderSizeCssVars = useMemo(() => {
    if (!borderSizeProp) return []
    return getCssVarsForProp(borderSizeProp, componentName, selectedVariants, selectedLayer, uikit)
  }, [borderSizeProp, componentName, selectedVariants, selectedLayer, uikit])

  const borderRadiusCssVars = useMemo(() => {
    // Button border-radius lives at the content × size cross-variant axis.
    // parseComponentStructure tags these tokens as variantProp='size', so getCssVarsForProp
    // cannot resolve them correctly when the content variant changes.
    // Compute the authoritative CSS var directly from selectedVariants.
    if (componentName.toLowerCase() === 'button') {
      const cv = selectedVariants.content || 'label'
      const sv = selectedVariants.size || 'default'
      return [
        buildComponentCssVarPath(
          'Button',
          'variants',
          'content',
          cv,
          'variants',
          'sizes',
          sv,
          'properties',
          'border-radius',
        ),
      ]
    }
    if (!borderRadiusProp) return []
    return getCssVarsForProp(
      borderRadiusProp,
      componentName,
      selectedVariants,
      selectedLayer,
      uikit,
    )
  }, [borderRadiusProp, componentName, selectedVariants, selectedLayer, uikit])

  const borderColorCssVars = useMemo(() => {
    if (!borderColorProp) return []
    return getCssVarsForProp(borderColorProp, componentName, selectedVariants, selectedLayer, uikit)
  }, [borderColorProp, componentName, selectedVariants, selectedLayer, uikit])

  const borderStyleCssVars = useMemo(() => {
    if (!borderStyleProp) return []
    return getCssVarsForProp(borderStyleProp, componentName, selectedVariants, selectedLayer, uikit)
  }, [borderStyleProp, componentName, selectedVariants, selectedLayer, uikit])

  const borderSizeVar = borderSizeCssVars[0] || borderSizeProp?.cssVar || ''
  const borderRadiusVar = borderRadiusCssVars[0] || borderRadiusProp?.cssVar || ''
  const borderColorVar = borderColorCssVars[0] || borderColorProp?.cssVar || ''
  const borderStyleVar = borderStyleCssVars[0] || borderStyleProp?.cssVar || ''

  // Border Size Control
  const BorderSizeControl = useMemo(() => {
    if (!borderSizeVar) return null

    return () => {
      const { uikit } = useVars()
      const globalRef = useGlobalRefControl(borderSizeVar, uikit)
      const isAttached = globalRef.isAttached
      const finalEditIcon = globalRef.editIcon
      const finalOnEditIconClick = globalRef.handleGlobeClick
      const finalEditIconTitle = globalRef.editIconTitle

      const [value, setValue] = useState(() => {
        const currentValue = readCssVar(borderSizeVar)
        const resolvedValue = readCssVarResolved(borderSizeVar)
        const valueStr = resolvedValue || currentValue || '0px'
        const match = valueStr.match(/^(-?\d+(?:\.\d+)?)px$/i)
        return match ? Math.max(0, Math.min(10, parseFloat(match[1]))) : 0
      })

      useEffect(() => {
        const handleUpdate = (event?: Event) => {
          if (event && event.type === 'cssVarsUpdated') {
            const updatedVars = (event as CustomEvent).detail?.cssVars
            if (updatedVars && Array.isArray(updatedVars)) {
              const hasRelevantUpdate = isVarInChain(borderSizeVar, updatedVars)
              if (!hasRelevantUpdate) return
            }
          }

          setTimeout(() => {
            const currentValue = readCssVar(borderSizeVar)
            const resolvedValue = readCssVarResolved(borderSizeVar)
            const valueStr = resolvedValue || currentValue || '0px'
            const match = valueStr.match(/^(-?\d+(?:\.\d+)?)px$/i)
            if (match) {
              setValue(Math.max(0, Math.min(10, parseFloat(match[1]))))
            }
          }, 0)
        }
        window.addEventListener('cssVarsUpdated', handleUpdate as EventListener)
        window.addEventListener('cssVarsReset', handleUpdate as EventListener)
        return () => {
          window.removeEventListener('cssVarsUpdated', handleUpdate as EventListener)
          window.removeEventListener('cssVarsReset', handleUpdate as EventListener)
        }
      }, [borderSizeVar])

      const handleChange = useCallback(
        (val: number | [number, number]) => {
          const numValue = typeof val === 'number' ? val : val[0]
          const clampedValue = Math.max(0, Math.min(10, Math.round(numValue)))
          setValue(clampedValue)
          updateCssVar(borderSizeVar, `${clampedValue}px`)
          window.dispatchEvent(
            new CustomEvent('cssVarsUpdated', {
              detail: { cssVars: [borderSizeVar] },
            }),
          )
        },
        [borderSizeVar],
      )

      const handleChangeCommitted = useCallback(
        (val: number | [number, number]) => {
          const numValue = typeof val === 'number' ? val : val[0]
          const clampedValue = Math.max(0, Math.min(10, Math.round(numValue)))
          setValue(clampedValue)
          updateCssVar(borderSizeVar, `${clampedValue}px`)
          window.dispatchEvent(
            new CustomEvent('cssVarsUpdated', {
              detail: { cssVars: [borderSizeVar] },
            }),
          )
        },
        [borderSizeVar],
      )

      return (
        <Slider
          value={value}
          onChange={handleChange}
          onChangeCommitted={handleChangeCommitted}
          min={0}
          max={10}
          step={1}
          layer="layer-1"
          layout="stacked"
          showInput={false}
          showValueLabel={true}
          valueLabel={(val) => `${Math.round(val)}px`}
          minLabel="0px"
          maxLabel="10px"
          showMinMaxLabels={false}
          disabled={isAttached}
          label={
            <Label
              layer="layer-1"
              layout="stacked"
              editIcon={finalEditIcon}
              onEditIconClick={finalOnEditIconClick}
              editIconTitle={finalEditIconTitle}
            >
              Size
            </Label>
          }
        />
      )
    }
  }, [borderSizeVar])

  // Border Radius Control - use brand border radius slider
  const BorderRadiusControl = useMemo(() => {
    if (!borderRadiusVar) return null

    return () => {
      const { uikit } = useVars()
      const globalRef = useGlobalRefControl(borderRadiusVar, uikit)
      const isAttached = globalRef.isAttached
      const finalEditIcon = globalRef.editIcon
      const finalOnEditIconClick = globalRef.handleGlobeClick
      const finalEditIconTitle = globalRef.editIconTitle

      return (
        <BrandBorderRadiusSlider
          targetCssVar={borderRadiusVar}
          label="Corner radius"
          layer="layer-1"
          disabled={isAttached}
          editIcon={finalEditIcon}
          onEditIconClick={finalOnEditIconClick}
          editIconTitle={finalEditIconTitle}
        />
      )
    }
  }, [borderRadiusVar])

  // Border Color Control
  const BorderColorControl = useMemo(() => {
    if (!includeColor || !borderColorVar) return null

    return () => {
      const { uikit } = useVars()
      const globalRef = useGlobalRefControl(borderColorVar, uikit)
      const isAttached = globalRef.isAttached
      const finalEditIcon = globalRef.editIcon
      const finalOnEditIconClick = globalRef.handleGlobeClick
      const finalEditIconTitle = globalRef.editIconTitle

      return (
        <PaletteColorControl
          targetCssVar={borderColorVar}
          targetCssVars={borderColorCssVars.length > 1 ? borderColorCssVars : undefined}
          currentValueCssVar={borderColorVar}
          label="Color"
          disabled={isAttached}
          editIcon={finalEditIcon}
          onEditIconClick={finalOnEditIconClick}
          editIconTitle={finalEditIconTitle}
        />
      )
    }
  }, [includeColor, borderColorVar, borderColorCssVars])

  // Border Style Control
  const BorderStyleControl = useMemo(() => {
    if (!borderStyleVar) return null

    const styleConfig = groupedPropsConfig?.[stylePropName] as
      (ToolbarPropConfig & { options?: any[] }) | undefined
    if (!styleConfig?.options?.length) return null

    return () => {
      const currentValue = useCssVar(borderStyleVar, '')
      const cleanValue =
        (typeof currentValue === 'string' ? currentValue : String(currentValue))
          .trim()
          .replace(/^["']|["']$/g, '') ||
        (typeof styleConfig.options![0] === 'string'
          ? styleConfig.options![0]
          : ((styleConfig.options![0] as any).value ?? ''))

      const dropdownItems = styleConfig.options!.map((opt: any) => {
        if (typeof opt === 'string') {
          return { value: opt, label: toSentenceCase(opt) }
        }
        const IconComp = opt.icon ? iconNameToReactComponent(opt.icon) : null
        return {
          value: opt.value,
          label: opt.label,
          leadingIcon: IconComp ? <IconComp size={16} /> : undefined,
        }
      })

      return (
        <div style={{ marginBottom: '8px' }}>
          <Dropdown
            items={dropdownItems}
            value={cleanValue}
            onChange={(value) => {
              const varsToUpdate =
                borderStyleCssVars.length > 0 ? borderStyleCssVars : [borderStyleVar]
              varsToUpdate.forEach((v) => updateCssVar(v, value))
              window.dispatchEvent(
                new CustomEvent('cssVarsUpdated', {
                  detail: { cssVars: varsToUpdate },
                }),
              )
            }}
            label="Style"
            layer="layer-1"
            layout="stacked"
            disableTopBottomMargin={true}
          />
        </div>
      )
    }
  }, [borderStyleVar, borderStyleCssVars, groupedPropsConfig, stylePropName])

  // Check visibility from toolbar config
  const borderSizeVisible = true
  const borderRadiusVisible = true
  const borderStyleVisible = true
  const borderColorVisible = true || true

  return (
    <div className="border-group-toolbar">
      {BorderSizeControl && borderSizeVisible && (
        <div className="border-group-control">
          <BorderSizeControl />
        </div>
      )}
      {BorderRadiusControl && borderRadiusVisible && (
        <div className="border-group-control">
          <BorderRadiusControl />
        </div>
      )}
      {BorderStyleControl && borderStyleVisible && (
        <div className="border-group-control">
          <BorderStyleControl />
        </div>
      )}
      {BorderColorControl && borderColorVisible && (
        <div className="border-group-control">
          <BorderColorControl />
        </div>
      )}
    </div>
  )
}
