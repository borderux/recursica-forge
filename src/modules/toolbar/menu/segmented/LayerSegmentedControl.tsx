import { iconNameToReactComponent } from '../../../components/iconUtils'
import { useThemeMode } from '../../../theme/ThemeModeContext'
import { useVars } from '../../../vars/VarsContext'
import { useMemo } from 'react'
import './LayerSegmentedControl.css'
import { genericLayerProperty, genericLayerText } from '../../../../core/css/cssVarBuilder'
import { brandModes } from '../../../../core/types/brand'
import { objectAt } from '../../../../core/types/json'

interface LayerSegmentedControlProps {
  selected: string
  onSelect: (layer: string) => void
  className?: string
}

export default function LayerSegmentedControl({
  selected,
  onSelect,
  className = '',
}: LayerSegmentedControlProps) {
  const { mode } = useThemeMode()
  const { theme } = useVars()

  // Dynamically get all available layers from theme
  const layers = useMemo(() => {
    const modes = brandModes(theme)
    const layersData = objectAt(modes, mode, 'layers') ?? objectAt(modes, mode, 'layer') ?? {}
    const layerKeys = Object.keys(layersData)
      .filter((key) => /^layer-\d+$/.test(key))
      .sort((a, b) => {
        const aNum = parseInt(a.replace('layer-', ''), 10)
        const bNum = parseInt(b.replace('layer-', ''), 10)
        return aNum - bNum
      })
    return layerKeys.length > 0 ? layerKeys : ['layer-0', 'layer-1', 'layer-2', 'layer-3'] // Fallback for initial load
  }, [theme, mode])

  const LayerIcon = iconNameToReactComponent('square-3-stack-3d')

  return (
    <div className={`layer-segmented-control ${className}`}>
      {LayerIcon && <LayerIcon className="layer-segmented-control-icon" />}
      <span className="layer-segmented-control-label">Layer</span>
      <div
        className="layer-segmented-control-buttons"
        style={{
          border: `1px solid var(${genericLayerProperty(0, 'border-color')})`,
          borderRadius: `var(${genericLayerProperty(0, 'border-radius')})`,
        }}
      >
        {layers.map((layer, index) => {
          const isSelected = selected === layer
          const layerNumber = index.toString()
          return (
            <button
              key={layer}
              className={`layer-segmented-control-button ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(layer)}
              style={{
                background: isSelected
                  ? `var(${genericLayerProperty(1, 'surface')})`
                  : 'transparent',
                color: isSelected
                  ? `var(${genericLayerText(1, 'color')})`
                  : `var(${genericLayerText(0, 'color')})`,
                fontWeight: isSelected ? 600 : 400,
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.background = `var(${genericLayerProperty(0, 'surface-hover')})`
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.background = 'transparent'
                }
              }}
            >
              {layerNumber}
            </button>
          )
        })}
      </div>
    </div>
  )
}
