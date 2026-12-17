/**
 * Button — common types
 *
 * Single source of truth for the Button prop vocabulary, shared by the dispatcher
 * (`adapters/Button.tsx`) and the per-library wrapper (`adapters/mantine/Button`).
 */

import type { ComponentLayer, LibrarySpecificProps } from '../../registry/types'

export type ButtonProps = {
  children?: React.ReactNode
  /**
   * `solid`/`outline`/`text` are Recursica's built-in style names, independent of whatever the
   * underlying kit calls its own variant scale. Any other string names a custom style defined
   * in the UI kit, matching `RecursicaButtonProps['variant']` in `@recursica/adapter-common`.
   */
  variant?: 'solid' | 'outline' | 'text' | (string & {})
  size?: 'default' | 'small'
  layer?: ComponentLayer
  elevation?: string // e.g., "elevation-0", "elevation-1", etc.
  disabled?: boolean
  onClick?: (e: React.MouseEvent) => void
  type?: 'button' | 'submit' | 'reset'
  className?: string
  style?: React.CSSProperties
  icon?: React.ReactNode
  title?: string
} & LibrarySpecificProps
