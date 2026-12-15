/**
 * GlobalRefModal
 *
 * Shown when a user edits a component property that is backed by a
 * shared `{ui-kit.globals.*}` reference.  Asks whether to update the
 * global (affecting all components that share it) or override just
 * the current component.
 */

import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Panel } from '../../../components/adapters/Panel'
import { Modal } from '../../../components/adapters/Modal'
import { Button } from '../../../components/adapters/Button'
import { Tree } from '../../../components/adapters/Tree'
import { useThemeMode } from '../../theme/ThemeModeContext'
import type { GlobalRefConflict } from '../../../core/css/globalRefInterceptor'
import { resolveGlobalRefConflict } from '../../../core/css/globalRefInterceptor'
import { updateCssVar } from '../../../core/css/updateCssVar'
import PaletteColorControl from '../../forms/PaletteColorControl'
import BrandBorderRadiusSlider from '../utils/BrandBorderRadiusSlider'
import BrandDimensionSliderInline from '../utils/BrandDimensionSliderInline'
import PixelValueSliderInline from '../utils/PixelValueSliderInline'
import { useVars } from '../../vars/VarsContext'
import { iconNameToReactComponent } from '../../components/iconUtils'
import { Slider } from '../../../components/adapters/Slider'
import { Label } from '../../../components/adapters/Label'
import { readCssVar, readCssVarResolved } from '../../../core/css/readCssVar'
import { getVarsStore } from '../../../core/store/varsStore'
import { getJsonPath, isJsonObject, type JsonValue } from '../../../core/types/json'
import OpacitySlider from '../utils/OpacitySlider'

function BorderSizeSliderInline({ targetCssVar, label }: { targetCssVar: string; label: string }) {
  const [value, setValue] = useState(() => {
    const currentValue = readCssVar(targetCssVar)
    const resolvedValue = readCssVarResolved(targetCssVar)
    const valueStr = resolvedValue || currentValue || '0px'
    const match = valueStr.match(/^(-?\d+(?:\.\d+)?)px$/i)
    return match ? Math.max(0, Math.min(10, parseFloat(match[1]))) : 0
  })

  useEffect(() => {
    const handleUpdate = () => {
      const currentValue = readCssVar(targetCssVar)
      const resolvedValue = readCssVarResolved(targetCssVar)
      const valueStr = resolvedValue || currentValue || '0px'
      const match = valueStr.match(/^(-?\d+(?:\.\d+)?)px$/i)
      if (match) {
        setValue(Math.max(0, Math.min(10, parseFloat(match[1]))))
      }
    }
    window.addEventListener('cssVarsUpdated', handleUpdate)
    window.addEventListener('cssVarsReset', handleUpdate)
    return () => {
      window.removeEventListener('cssVarsUpdated', handleUpdate)
      window.removeEventListener('cssVarsReset', handleUpdate)
    }
  }, [targetCssVar])

  const handleChange = (val: number | [number, number]) => {
    const numValue = typeof val === 'number' ? val : val[0]
    const clampedValue = Math.max(0, Math.min(10, Math.round(numValue)))
    setValue(clampedValue)
    updateCssVar(targetCssVar, `${clampedValue}px`)
    window.dispatchEvent(
      new CustomEvent('cssVarsUpdated', {
        detail: { cssVars: [targetCssVar] },
      }),
    )
  }

  const handleChangeCommitted = (val: number | [number, number]) => {
    const numValue = typeof val === 'number' ? val : val[0]
    const clampedValue = Math.max(0, Math.min(10, Math.round(numValue)))
    setValue(clampedValue)
    updateCssVar(targetCssVar, `${clampedValue}px`)
    window.dispatchEvent(
      new CustomEvent('cssVarsUpdated', {
        detail: { cssVars: [targetCssVar] },
      }),
    )
  }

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
      label={
        <Label layer="layer-1" layout="stacked">
          {label}
        </Label>
      }
    />
  )
}

export interface GlobalRefModalProps {
  isOpen: boolean
  onClose: () => void
  conflict: GlobalRefConflict | null
}

export function GlobalRefModal({ isOpen, onClose, conflict }: GlobalRefModalProps) {
  const navigate = useNavigate()
  const [rememberChoice, setRememberChoice] = useState(false)
  const [hasChanged, setHasChanged] = useState(false)
  const [showResetConfirmation, setShowResetConfirmation] = useState(false)
  const { mode } = useThemeMode()
  const { uikit } = useVars()
  const layerElements = `--recursica_brand_modes_${mode}_layers_layer-1_elements`

  // Scan uikit for components using the same global variable reference
  const otherComponents = useMemo(() => {
    if (!uikit || !conflict || !conflict.originalDtcgRef) return []
    const componentsObj = getJsonPath(uikit, ['ui-kit', 'components']) ?? uikit.components
    if (!isJsonObject(componentsObj)) return []
    const matches: string[] = []

    function hasValue(obj: JsonValue | undefined, val: string): boolean {
      if (typeof obj === 'string') return obj === val
      if (Array.isArray(obj)) return obj.some((item) => hasValue(item, val))
      if (isJsonObject(obj)) return Object.values(obj).some((item) => hasValue(item, val))
      return false
    }

    for (const compKey of Object.keys(componentsObj)) {
      if (hasValue(componentsObj[compKey], conflict.originalDtcgRef)) {
        matches.push(compKey)
      }
    }

    // Filter out the current component key
    const currentSlug = conflict.componentName.toLowerCase().replace(/\s+/g, '-')
    const currentCompKey = conflict.cssVarName
      .replace(/^--recursica_ui-kit_(?:modes_(?:light|dark)_)?/, '')
      .split('_')[0]
      .toLowerCase()

    return matches.filter((c) => {
      const norm = c.toLowerCase()
      return (
        norm !== currentSlug &&
        norm !== `${currentSlug}-group` &&
        norm.replace(/-group$/, '') !== currentSlug &&
        norm !== currentCompKey &&
        norm !== `${currentCompKey}-group` &&
        norm.replace(/-group$/, '') !== currentCompKey
      )
    })
  }, [uikit, conflict])

  const treeData = useMemo(() => {
    const children =
      otherComponents.length === 0
        ? [{ value: 'none', label: 'None' }]
        : otherComponents
            .map((compKey) => {
              const displayLabel = compKey
                .split('-')
                .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ')
              return {
                value: compKey,
                label: displayLabel,
              }
            })
            .sort((a, b) => a.label.localeCompare(b.label))

    return [
      {
        value: 'other-components-root',
        label: 'Components using global variable',
        children,
      },
    ]
  }, [otherComponents])

  // Store the initial value of the global variable from the UIKit JSON when the modal opens
  const [initialGlobalDtcgValue, setInitialGlobalDtcgValue] = useState<any>(null)

  if (!isOpen && initialGlobalDtcgValue !== null) {
    setInitialGlobalDtcgValue(null)
  } else if (isOpen && conflict?.globalRefPath && uikit && initialGlobalDtcgValue === null) {
    const path = conflict.globalRefPath.split('.')
    let node: any = uikit
    for (const seg of path) {
      if (node && typeof node === 'object') node = node[seg]
      else {
        node = undefined
        break
      }
    }
    if (node && typeof node === 'object' && node.$value !== undefined && node.$value !== null) {
      setInitialGlobalDtcgValue(node.$value)
    }
  }

  useEffect(() => {
    if (!conflict?.globalCssVarName) return
    const handleCssVarUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (!detail?.cssVars || detail.cssVars.includes(conflict.globalCssVarName)) {
        setHasChanged(true)
      }
    }
    window.addEventListener('cssVarsUpdated', handleCssVarUpdate)
    return () => {
      window.removeEventListener('cssVarsUpdated', handleCssVarUpdate)
    }
  }, [conflict?.globalCssVarName])

  if (!conflict) return null

  const isDetached = !!conflict.isDetached

  const handleOverride = () => {
    let resolvedValue = ''
    if (conflict.originalDtcgRef && uikit) {
      const globalPath = conflict.originalDtcgRef.slice(1, -1).split('.')
      let node: any = uikit
      for (const seg of globalPath) {
        if (node && typeof node === 'object') {
          node = node[seg]
        } else {
          node = undefined
          break
        }
      }
      if (node && typeof node === 'object') {
        const rawVal = node.$value ?? ''
        if (rawVal && typeof rawVal === 'object') {
          resolvedValue = `${(rawVal as any).value}${(rawVal as any).unit || ''}`
        } else {
          resolvedValue = rawVal
        }
      }
    }

    if (!resolvedValue) {
      resolvedValue =
        conflict.newValue ||
        (conflict.globalCssVarName
          ? document.documentElement.style.getPropertyValue(conflict.globalCssVarName).trim() ||
            `var(${conflict.globalCssVarName})`
          : '')
    }

    const conflictWithResolved = { ...conflict, newValue: resolvedValue }

    resolveGlobalRefConflict('override', conflictWithResolved, rememberChoice)
    setRememberChoice(false)
    setHasChanged(false)
    onClose()
  }

  const getValueFromUikit = (uikitJson: any, pathStr: string) => {
    if (!uikitJson || !pathStr) return null
    const path = pathStr.split('.')
    let node: any = uikitJson
    for (const seg of path) {
      if (node && typeof node === 'object') {
        node = node[seg]
      } else {
        node = undefined
        break
      }
    }
    if (node && typeof node === 'object' && node.$value !== undefined) {
      return node.$value
    }
    return node
  }

  const performReset = (rawDtcgValue: any) => {
    if (!conflict.globalCssVarName) return

    let restoreValue = rawDtcgValue
    if (
      typeof restoreValue === 'string' &&
      restoreValue.startsWith('{') &&
      restoreValue.endsWith('}')
    ) {
      restoreValue = `var(--recursica_${restoreValue.slice(1, -1).replace(/\./g, '_')})`
    } else if (
      typeof restoreValue === 'object' &&
      restoreValue !== null &&
      'value' in restoreValue
    ) {
      restoreValue = `${restoreValue.value}${restoreValue.unit || ''}`
    }

    updateCssVar(conflict.globalCssVarName, restoreValue)
    setHasChanged(false)
    window.dispatchEvent(
      new CustomEvent('cssVarsUpdated', {
        detail: { cssVars: [conflict.globalCssVarName] },
      }),
    )
  }

  const handleResetToDefault = () => {
    const store = getVarsStore()
    const pristine = store.getPristineUikit()
    const val = getValueFromUikit(pristine, conflict.globalRefPath || '')
    if (val !== null && val !== undefined) {
      performReset(val)
    }
    setShowResetConfirmation(false)
  }

  const handleResetToImported = () => {
    const store = getVarsStore()
    const imported = store.getImportedUikit()
    const val = getValueFromUikit(imported, conflict.globalRefPath || '')
    if (val !== null && val !== undefined) {
      performReset(val)
    }
    setShowResetConfirmation(false)
  }

  const handleReset = () => {
    const store = getVarsStore()
    const hasImported = store.hasUserImportedFiles()

    if (hasImported) {
      setShowResetConfirmation(true)
    } else {
      // Revert directly to pristine/default JSON value
      const pristine = store.getPristineUikit()
      const val = getValueFromUikit(pristine, conflict.globalRefPath || '')
      if (val !== null && val !== undefined) {
        performReset(val)
      }
    }
  }

  const handleReattach = () => {
    resolveGlobalRefConflict('cancel', conflict, false)
    setRememberChoice(false)
    setHasChanged(false)
    onClose()
  }

  const handleClose = () => {
    // 1. Immediately close the modal in UI to start transition
    onClose()

    // 2. Defer heavy recomputation so closing is smooth and instant
    setTimeout(() => {
      if (isDetached) return

      if (hasChanged) {
        const latestValue = document.documentElement.style
          .getPropertyValue(conflict.globalCssVarName)
          .trim()
        const conflictWithLatest = { ...conflict, newValue: latestValue }
        resolveGlobalRefConflict('update-global', conflictWithLatest, false)
      } else {
        // Only resolve/cancel if the DOM value was actually modified by a toolbar preview
        const root = document.documentElement
        const baseVar = conflict.cssVarName.replace(
          /^--recursica_ui-kit_(?:modes_(?:light|dark)_)?/,
          '',
        )
        const nonThemedVar = `--recursica_ui-kit_${baseVar}`
        const currentDomValue = root.style.getPropertyValue(nonThemedVar).trim()

        if (currentDomValue && currentDomValue !== conflict.previousValue) {
          resolveGlobalRefConflict('cancel', conflict, false)
        }
      }

      setRememberChoice(false)
      setHasChanged(false)
    }, 50)
  }

  const bodyStyle: React.CSSProperties = {
    margin: 0,
    fontSize: 'var(--recursica_brand_typography_body-font-size)',
    fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
    fontFamily: 'var(--recursica_brand_typography_body-font-family)',
    letterSpacing: 'var(--recursica_brand_typography_body-font-letter-spacing)',
    lineHeight: 'var(--recursica_brand_typography_body-line-height)',
    color: `var(${layerElements}_text-color)`,
    opacity: `var(${layerElements}_text-high-emphasis)`,
  }

  const renderInlineControl = () => {
    if (!conflict.globalCssVarName) return null
    const lowerVar = conflict.globalCssVarName.toLowerCase()

    // Opacity globals (e.g. states/disabled) carry a bare 0–1 number rather than a
    // dimension/colour, so they need the token-stop opacity slider, not a px slider.
    const resolvedNum = (readCssVarResolved(conflict.globalCssVarName) || '').trim()
    const isOpacity =
      lowerVar.includes('opacity') ||
      lowerVar.includes('emphasis') ||
      /^(0|1)(\.\d+)?$|^\.\d+$/.test(resolvedNum)

    const getSimpleLabel = () => {
      if (isOpacity) return 'Opacity'
      if (lowerVar.includes('border-size') || lowerVar.includes('border-width')) return 'Size'
      if (lowerVar.includes('radius')) return 'Radius'
      if (lowerVar.includes('color')) return 'Color'
      if (conflict.globalRefLabel) {
        const parts = conflict.globalRefLabel.split(' / ')
        return parts[parts.length - 1]
      }
      return 'Value'
    }

    const simpleLabel = getSimpleLabel()

    if (isOpacity) {
      return (
        <OpacitySlider
          targetCssVar={conflict.globalCssVarName}
          label={simpleLabel}
          layer="layer-1"
        />
      )
    }

    if (lowerVar.includes('color')) {
      return <PaletteColorControl targetCssVar={conflict.globalCssVarName} label={simpleLabel} />
    }

    if (lowerVar.includes('radius')) {
      return (
        <BrandBorderRadiusSlider targetCssVar={conflict.globalCssVarName} label={simpleLabel} />
      )
    }

    if (lowerVar.includes('border-size') || lowerVar.includes('border-width')) {
      return <BorderSizeSliderInline targetCssVar={conflict.globalCssVarName} label={simpleLabel} />
    }

    if (
      lowerVar.includes('dimension') ||
      lowerVar.includes('size') ||
      lowerVar.includes('padding') ||
      lowerVar.includes('margin') ||
      lowerVar.includes('gap')
    ) {
      const isPixelValue =
        (typeof initialGlobalDtcgValue === 'string' && initialGlobalDtcgValue.endsWith('px')) ||
        (typeof initialGlobalDtcgValue === 'object' &&
          initialGlobalDtcgValue !== null &&
          initialGlobalDtcgValue.unit === 'px')

      if (isPixelValue) {
        // Derive a sensible px range: widths/heights need a large ceiling; other dimensions
        // (padding/margin/gap) stay small. Always ensure the current value fits within the range.
        const currentPx = (() => {
          if (typeof initialGlobalDtcgValue === 'string') {
            const m = initialGlobalDtcgValue.match(/(-?\d+(?:\.\d+)?)\s*px/i)
            return m ? parseFloat(m[1]) : 0
          }
          if (
            initialGlobalDtcgValue &&
            typeof initialGlobalDtcgValue === 'object' &&
            typeof initialGlobalDtcgValue.value === 'number'
          ) {
            return initialGlobalDtcgValue.value
          }
          return 0
        })()
        const baseMax = lowerVar.includes('width') || lowerVar.includes('height') ? 1000 : 40
        const maxPixelValue = Math.max(baseMax, Math.ceil(currentPx))
        return (
          <PixelValueSliderInline
            targetCssVar={conflict.globalCssVarName}
            label={simpleLabel}
            minPixelValue={0}
            maxPixelValue={maxPixelValue}
          />
        )
      }

      const dimensionCategory = lowerVar.includes('icon')
        ? 'icons'
        : lowerVar.includes('text') || lowerVar.includes('font')
          ? 'text-size'
          : 'general'
      return (
        <BrandDimensionSliderInline
          targetCssVar={conflict.globalCssVarName}
          label={simpleLabel}
          dimensionCategory={dimensionCategory as any}
        />
      )
    }

    return (
      <p style={bodyStyle}>
        Inline editing is not available for this type of global token. Please modify it from the
        Theme Settings.
      </p>
    )
  }

  if (isDetached) {
    return (
      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title="Remove override?"
        layer="layer-1"
        showFooter={true}
        primaryActionLabel="Reattach to global variable"
        onPrimaryAction={handleReattach}
        showSecondaryButton={true}
        secondaryActionLabel="Cancel"
        onSecondaryAction={handleClose}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={bodyStyle}>
            This property is currently overridden and detached from the global variable{' '}
            <strong style={{ fontFamily: 'inherit', fontWeight: 600 }}>
              {conflict.globalRefLabel}
            </strong>
            .
          </p>
          <p style={bodyStyle}>
            Would you like to reattach it so that it inherits changes from the global theme variable
            again?
          </p>
        </div>
      </Modal>
    )
  }

  return (
    <>
      <Panel
        isOpen={isOpen}
        onClose={handleClose}
        title="Global variable"
        position="right"
        overlay={true}
        width="400px"
        layer="layer-1"
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button variant="outline" onClick={handleOverride}>
              Detach and override value
            </Button>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <p style={bodyStyle}>
            This property value is referencing a global variable. Making changes will affect all
            components that use the same global variable{' '}
            <strong style={{ fontFamily: 'inherit', fontWeight: 600 }}>
              {conflict.globalRefLabel}
            </strong>
            .
          </p>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '12px',
            }}
          >
            <div style={{ width: '100%' }}>{renderInlineControl()}</div>

            <Button
              variant="outline"
              size="small"
              layer="layer-1"
              onClick={handleReset}
              icon={(() => {
                const UndoIcon = iconNameToReactComponent('arrow-uturn-left')
                return UndoIcon ? <UndoIcon style={{ width: 14, height: 14 }} /> : undefined
              })()}
            >
              Reset
            </Button>

            {/* Tree Component for Other Components */}
            <div style={{ marginTop: '16px', width: '100%' }}>
              <Tree
                data={treeData}
                layer="layer-1"
                selected={[]}
                onSelect={(selectedKeys) => {
                  const key = selectedKeys[0]
                  if (key && key !== 'other-components-root' && key !== 'none') {
                    navigate(`/components/${key}`)
                  }
                }}
                style={{ width: '100%' }}
              />
            </div>
          </div>
        </div>
      </Panel>

      <Modal
        isOpen={showResetConfirmation}
        onClose={() => setShowResetConfirmation(false)}
        title="Reset global variable"
        layer="layer-2"
        showFooter={false}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <p style={bodyStyle}>
            Would you like to revert the global variable{' '}
            <strong style={{ fontFamily: 'inherit', fontWeight: 600 }}>
              {conflict.globalRefLabel}
            </strong>{' '}
            to the original default JSON value or the last imported JSON value?
          </p>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button variant="outline" onClick={() => setShowResetConfirmation(false)}>
              Cancel
            </Button>
            <Button variant="outline" onClick={handleResetToImported}>
              Revert to Imported
            </Button>
            <Button variant="solid" onClick={handleResetToDefault}>
              Revert to Default
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
