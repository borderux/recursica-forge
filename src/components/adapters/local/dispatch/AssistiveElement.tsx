/**
 * AssistiveElement Component Adapter
 *
 * Unified AssistiveElement component that renders the appropriate library implementation
 * based on the current UI kit selection.
 * Used for help text and error text in forms.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type AssistiveElementProps = {
  text: string
  variant?: 'help' | 'error'
  icon?: React.ReactNode
  layer?: ComponentLayer
  className?: string
  style?: React.CSSProperties
  id?: string
} & LibrarySpecificProps

export function AssistiveElement({
  text,
  variant = 'help',
  icon,
  layer = 'layer-0',
  className,
  style,
  mantine,
}: AssistiveElementProps) {
  const Component = useComponent('AssistiveElement')

  // Re-render when the text CSS variables read below change
  useCssVarsRevision()

  return (
    <Suspense fallback={<span />}>
      <Component
        text={text}
        variant={variant}
        icon={icon}
        layer={layer}
        className={className}
        style={style}
        mantine={mantine}
      />
    </Suspense>
  )
}
