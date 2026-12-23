/**
 * Modal Component Adapter
 *
 * Unified Modal component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense, useEffect } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { getComponentLevelCssVar } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar } from '../../../../core/css/readCssVar'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type ModalProps = {
  children?: React.ReactNode
  content?: React.ReactNode // Slot content, can be text or component
  isOpen: boolean
  onClose: () => void
  title?: React.ReactNode
  showHeader?: boolean
  /** Show the header close (×) button. Defaults to true. Set false to force a decision via the footer. */
  showCloseButton?: boolean
  showFooter?: boolean
  scrollable?: boolean
  padding?: boolean
  showSecondaryButton?: boolean
  primaryActionLabel?: string
  onPrimaryAction?: () => void
  secondaryActionLabel?: string
  onSecondaryAction?: () => void
  primaryActionDisabled?: boolean
  secondaryActionDisabled?: boolean
  size?: string | number
  layer?: ComponentLayer
  elevation?: string // e.g., "elevation-0", "elevation-1", etc.
  className?: string
  style?: React.CSSProperties
  withOverlay?: boolean
  centered?: boolean
  position?: { x: number; y: number }
  trapFocus?: boolean
  zIndex?: number
  draggable?: boolean
  onPositionChange?: (position: { x: number; y: number }) => void
} & LibrarySpecificProps

export function Modal({
  children,
  content,
  isOpen,
  onClose,
  title,
  showHeader = true,
  showCloseButton = true,
  showFooter = true,
  scrollable = false,
  padding = true,
  showSecondaryButton = true,
  primaryActionLabel = 'Save',
  onPrimaryAction,
  secondaryActionLabel = 'Cancel',
  onSecondaryAction,
  primaryActionDisabled = false,
  secondaryActionDisabled = false,
  size = 'md',
  layer = 'layer-1', // Default to layer-1 for modals as they usually sit on top
  elevation,
  className,
  style,
  withOverlay = true,
  centered = true,
  position,
  trapFocus,
  zIndex,
  draggable,
  onPositionChange,
  mantine,
}: ModalProps) {
  const Component = useComponent('Modal')

  /**
   * Return submits an open modal, the way a form would. A textarea keeps Enter for newlines, and
   * a disabled primary action means there is nothing valid to submit.
   */
  useEffect(() => {
    if (!isOpen || !onPrimaryAction || primaryActionDisabled) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.isComposing)
        return
      const target = e.target as HTMLElement | null
      if (target?.tagName === 'TEXTAREA' || target?.isContentEditable) return
      // A focused button handles its own Enter; do not fire the primary action twice.
      if (target?.tagName === 'BUTTON' || target?.getAttribute?.('role') === 'button') return
      e.preventDefault()
      onPrimaryAction()
    }
    // Capture phase: a library modal may stop the event before it bubbles to the document.
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [isOpen, onPrimaryAction, primaryActionDisabled])

  // Get elevation from CSS vars if not provided as props
  const elevationVar = getComponentLevelCssVar('Modal', 'elevation')

  // Reactively read elevation from CSS variable
  useCssVarsRevision()
  const elevationValue = readCssVar(elevationVar)
  const elevationFromVar = elevationValue ? parseElevationValue(elevationValue) : undefined

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  return (
    <Suspense fallback={null}>
      <Component
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        content={content}
        showHeader={showHeader}
        showCloseButton={showCloseButton}
        showFooter={showFooter}
        scrollable={scrollable}
        padding={padding}
        showSecondaryButton={showSecondaryButton}
        primaryActionLabel={primaryActionLabel}
        onPrimaryAction={onPrimaryAction}
        secondaryActionLabel={secondaryActionLabel}
        onSecondaryAction={onSecondaryAction}
        primaryActionDisabled={primaryActionDisabled}
        secondaryActionDisabled={secondaryActionDisabled}
        size={size}
        layer={layer}
        elevation={componentElevation}
        className={className}
        style={style}
        withOverlay={withOverlay}
        centered={centered}
        position={position}
        trapFocus={trapFocus}
        zIndex={zIndex}
        draggable={draggable}
        onPositionChange={onPositionChange}
        mantine={mantine}
      >
        {children}
      </Component>
    </Suspense>
  )
}
