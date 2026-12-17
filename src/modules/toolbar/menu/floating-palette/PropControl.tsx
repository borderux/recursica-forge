import { ComponentProp, toSentenceCase } from '../../utils/componentToolbarUtils'
import { getPropLabel } from '../../utils/loadToolbarConfig'
import FloatingPalette from './FloatingPalette'
import type { ComponentLayer, ComponentName } from '../../../../components/registry/types'
import PropControlContent from './PropControlContent'
import './PropControl.css' // Keep prop-control specific styles

interface PropControlProps {
  prop: ComponentProp
  componentName: string
  selectedVariants: Record<string, string>
  selectedLayer: ComponentLayer
  anchorElement?: HTMLElement | null
  onClose: () => void
}

export default function PropControl({
  prop,
  componentName,
  selectedVariants,
  selectedLayer,
  anchorElement,
  onClose,
}: PropControlProps) {
  const renderControls = () => {
    return (
      <PropControlContent
        prop={prop}
        componentName={componentName as ComponentName}
        selectedVariants={selectedVariants}
        selectedLayer={selectedLayer}
      />
    )
  }

  if (!anchorElement) {
    return null
  }

  return (
    <FloatingPalette
      anchorElement={anchorElement}
      title={getPropLabel(componentName, prop.name) || toSentenceCase(prop.name)}
      onClose={onClose}
    >
      {renderControls()}
    </FloatingPalette>
  )
}
