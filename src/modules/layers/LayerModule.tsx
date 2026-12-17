import { useVars } from '../vars/VarsContext'
import { readCssVar } from '../../core/css/readCssVar'
import { useCssVarsRevision } from '../../components/hooks/useCssVar'
import { useThemeMode } from '../theme/ThemeModeContext'
import { RadioButtonItem } from '../../components/adapters/RadioButtonItem'
import { brandModes, brandRoot } from '../../core/types/brand'
import { getJsonPath, objectAt } from '../../core/types/json'
import { readChoices } from '../type/typeChoices'

type LayerModuleProps = {
  level?: number | string
  title?: string
  className?: string
  children?: React.ReactNode
  onSelect?: () => void
  isSelected?: boolean
}

export default function LayerModule({
  level,
  title,
  className,
  children,
  onSelect,
  isSelected,
}: LayerModuleProps) {
  const { theme } = useVars()
  const { mode } = useThemeMode()
  // Re-render on CSS var changes; the elevation and type styles below are read from them
  useCssVarsRevision()
  const layerId = level != null ? String(level) : '0'
  const brandPropBase = `--recursica_brand_layer_${layerId}_properties_`
  const brandTextBase = `--recursica_brand_layer_${layerId}_elements_text-`
  const brandInterBase = `--recursica_brand_layer_${layerId}_elements_interactive-`
  const includeBorder = !(layerId === '0')
  const paletteBackground = null

  // Read elevation from CSS variable first (for real-time updates), then fallback to theme JSON
  const elevationCssVar = `--recursica_brand_layer_${layerId}_properties_elevation`
  const elevationCssVarValue = readCssVar(elevationCssVar)?.trim()
  const elevationFromCssVar =
    elevationCssVarValue && /^elevation-\d+$/.test(elevationCssVarValue)
      ? elevationCssVarValue
      : null

  const elevationLevel = (() => {
    // First check CSS variable (for real-time updates)
    if (elevationFromCssVar) {
      const match = elevationFromCssVar.match(/elevation-(\d+)/)
      if (match) return match[1]
    }

    // Fallback to theme JSON
    const root = brandRoot(theme)
    // Support both old structure (brand.light.layer) and new structure (brand.modes.light.layers)
    const modes = brandModes(theme)

    // For regular layers
    const layerKey = `layer-${layerId}`
    const layerSpec =
      objectAt(modes, mode, 'layers', layerKey) ??
      objectAt(modes, mode, 'layer', layerKey) ??
      objectAt(root, mode, 'layers', layerKey) ??
      objectAt(root, mode, 'layer', layerKey)
    const v = getJsonPath(layerSpec, ['properties', 'elevation', '$value'])
    if (typeof v === 'string') {
      // Match both old format (brand.light.elevations.elevation-X) and new format (brand.modes.light.elevations.elevation-X)
      const m = v.match(/elevations?\.(elevation-(\d+))/i)
      if (m) return m[2]
      // Also check for direct elevation name format
      if (/^elevation-\d+$/.test(v.trim())) {
        const match = v.trim().match(/elevation-(\d+)/)
        if (match) return match[1]
      }
    }
    return String(layerId)
  })()
  const cssVarBoxShadow = `var(--recursica_brand_elevations_elevation-${elevationLevel}_x-axis, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_y-axis, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_blur, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_spread, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_shadow-color, var(--recursica_tokens_colors_scale-02_1000))`

  const pxOrUndefined = (value?: string) => {
    if (!value) return undefined
    if (/px$|em$|rem$|%$/.test(value)) return value
    if (!Number.isNaN(Number(value))) return `${value}px`
    return value
  }
  const buildTypeStyle = (prefix: string): React.CSSProperties => {
    const typeVar = (prop: string) => readCssVar(`--recursica_brand_typography_${prefix}-${prop}`)
    return {
      fontFamily: readChoices()[prefix]?.family || typeVar('font-family') || undefined,
      fontSize: pxOrUndefined(typeVar('font-size')),
      fontWeight: typeVar('font-weight') || 400,
      letterSpacing: typeVar('font-letter-spacing'),
      lineHeight: typeVar('line-height'),
      margin: '0 0 12px 0',
    }
  }
  const headingStyle = buildTypeStyle('h3')
  const bodyStyle = buildTypeStyle('body-1')

  const containerStyle = {
    backgroundColor: paletteBackground ?? `var(${brandPropBase}surface)`,
    color: `var(${brandTextBase}color)`,
    padding: `var(${brandPropBase}padding)`,
    border: includeBorder
      ? `var(${brandPropBase}border-size) solid var(${brandPropBase}border-color)`
      : undefined,
    borderRadius: includeBorder ? `var(${brandPropBase}border-radius)` : undefined,
    cursor: onSelect ? ('pointer' as const) : undefined,
    boxShadow: cssVarBoxShadow,
  }

  return (
    <div
      className={className ? `layer-container ${className}` : 'layer-container'}
      style={containerStyle}
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation()
          onSelect()
        }
      }}
      {...(layerId !== '0' ? { 'data-recursica-layer': layerId } : {})}
    >
      <div className="layer-content">
        <div className="layer-text-samples">
          {onSelect ? (
            <div
              style={{ marginBottom: 'var(--recursica_brand_dimensions_gutters_vertical)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <RadioButtonItem
                checked={!!isSelected}
                onChange={() => onSelect?.()}
                label={title || `Layer ${layerId}`}
              />
            </div>
          ) : title ? (
            <h3 style={{ ...headingStyle, fontWeight: 700 }}>{title}</h3>
          ) : null}
          {
            <>
              <p
                style={{
                  ...bodyStyle,
                  color: `var(${brandTextBase}color)`,
                  opacity: `var(${brandTextBase}high-emphasis)`,
                }}
              >
                High Emphasis Text / Icon
              </p>
              <p
                style={{
                  ...bodyStyle,
                  color: `var(${brandTextBase}color)`,
                  opacity: `var(${brandTextBase}low-emphasis)`,
                }}
              >
                Low Emphasis Text / Icon
              </p>
              <p
                style={{
                  ...bodyStyle,
                  color: `var(${brandInterBase}color)`,
                  opacity: `var(${brandInterBase}high-emphasis)`,
                }}
              >
                Interactive (Link / Button)
              </p>
              <p
                style={{
                  ...bodyStyle,
                  color: `var(${brandInterBase}color)`,
                  opacity: `var(--recursica_brand_states_disabled)`,
                }}
              >
                Disabled Interactive
              </p>
              <p
                style={{
                  color: `var(${brandTextBase}alert)`,
                  opacity: `var(${brandTextBase}high-emphasis)`,
                }}
              >
                Alert
              </p>
              <p
                style={{
                  color: `var(${brandTextBase}warning)`,
                  opacity: `var(${brandTextBase}high-emphasis)`,
                }}
              >
                Warning
              </p>
              <p
                style={{
                  color: `var(${brandTextBase}success)`,
                  opacity: `var(${brandTextBase}high-emphasis)`,
                }}
              >
                Success
              </p>
            </>
          }
        </div>
        {children ? <div style={{ display: 'grid', gap: 12 }}>{children}</div> : null}
      </div>
    </div>
  )
}
