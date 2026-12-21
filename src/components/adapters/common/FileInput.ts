/**
 * FileInput — common types
 *
 * Single source of truth for the FileInput prop vocabulary, shared by the dispatcher
 * (`adapters/FileInput.tsx`) and the per-library wrapper (`adapters/mantine/FileInput`).
 */

/** A file's identity: the same file picked twice gives the same value. Used as the list key. */
export function fileIdentity(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`
}

import type { ComponentLayer, LibrarySpecificProps } from '../../registry/types'

export type FileInputProps = {
  value?: File | File[] | null
  defaultValue?: File | File[] | null
  onChange?: (files: File | File[] | null) => void
  placeholder?: string
  label?: string
  helpText?: string
  errorText?: string
  leadingIcon?: React.ReactNode
  trailingIcon?: React.ReactNode
  state?: string // accepts custom state variant names
  /**
   * Narrowed (2026-08) to document the two values the real adapter actually
   * recognizes ('stacked'/'side-by-side' — anything else silently falls back to
   * 'stacked'), while still allowing custom strings through for other CSS-variable
   * lookup uses elsewhere in the app.
   */
  layout?: 'stacked' | 'side-by-side' | (string & {})
  layer?: ComponentLayer
  multiple?: boolean
  accept?: string
  required?: boolean
  optional?: boolean
  labelAlign?: 'left' | 'right'
  labelSize?: 'default' | 'small'
  id?: string
  name?: string
  className?: string
  style?: React.CSSProperties
  readOnly?: boolean
  disableTopBottomMargin?: boolean
  verticalPadding?: string | number
  iconSize?: string | number
} & LibrarySpecificProps

/**
 * What a per-library wrapper receives. Same vocabulary as `FileInputProps`, plus the ids the
 * dispatcher generates once for its label/help/error triad. The real adapter wires its own
 * aria relationships and has no slot for a caller-supplied id, so every wrapper drops these.
 */
export type FileInputAdapterProps = FileInputProps & {
  labelId?: string
  helpId?: string
  errorId?: string
}
