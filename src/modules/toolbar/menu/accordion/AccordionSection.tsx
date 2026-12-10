import { useState, ReactNode } from 'react'
import { iconNameToReactComponent } from '../../../components/iconUtils'
import { useThemeMode } from '../../../theme/ThemeModeContext'
import './AccordionSection.css'
import { genericLayerProperty } from '../../../../core/css/cssVarBuilder'

export interface AccordionSectionProps {
  title: string
  icon?: React.ComponentType<{ className?: string }> | null
  children: ReactNode
  defaultOpen?: boolean
  open?: boolean
  onToggle?: (isOpen: boolean) => void
  className?: string
  selectedValue?: string // For menu-based accordions, show the selected value
}

export default function AccordionSection({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  className = '',
  selectedValue,
}: AccordionSectionProps) {
  const { mode } = useThemeMode()
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : internalOpen

  // Open the uncontrolled section when defaultOpen turns on
  const [prevDefaultOpen, setPrevDefaultOpen] = useState(defaultOpen)
  const [prevIsControlled, setPrevIsControlled] = useState(isControlled)
  if (defaultOpen !== prevDefaultOpen || isControlled !== prevIsControlled) {
    setPrevDefaultOpen(defaultOpen)
    setPrevIsControlled(isControlled)
    if (!isControlled && defaultOpen) {
      setInternalOpen(defaultOpen)
    }
  }

  const PlusIcon = iconNameToReactComponent('plus')
  const MinusIcon = iconNameToReactComponent('minus')

  const handleToggle = () => {
    const newOpen = !isOpen
    if (isControlled) {
      onToggle?.(newOpen)
    } else {
      setInternalOpen(newOpen)
    }
  }

  return (
    <div className={`accordion-section ${className}`}>
      <button
        className={`accordion-header ${isOpen ? 'accordion-header-open' : ''}`}
        onClick={handleToggle}
        aria-expanded={isOpen}
      >
        <div className="accordion-header-content">
          {Icon && <Icon className="accordion-icon" />}
          <span className="accordion-title">{title}</span>
        </div>
        <div className="accordion-header-right">
          {selectedValue && <span className="accordion-selected-value">{selectedValue}</span>}
          {isOpen
            ? MinusIcon && <MinusIcon className="accordion-toggle-icon" />
            : PlusIcon && <PlusIcon className="accordion-toggle-icon" />}
        </div>
      </button>
      {isOpen && (
        <div
          className="accordion-content"
          data-recursica-layer="1"
          style={{
            background: `var(${genericLayerProperty(1, 'surface')})`,
            borderTop: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
          }}
        >
          {children}
        </div>
      )}
    </div>
  )
}
