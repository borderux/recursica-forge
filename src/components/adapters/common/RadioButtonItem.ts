/**
 * RadioButtonItem — common types
 *
 * Single source of truth for the RadioButtonItem prop vocabulary, shared by the dispatcher
 * (`adapters/RadioButtonItem.tsx`) and the per-library wrapper (`adapters/mantine/RadioButtonItem`).
 */

import type { RadioButtonProps } from './RadioButton'
import type { LibrarySpecificProps } from '../../registry/types'
import type { SelectionItemState, SelectionItemStateKeys } from './selectionGroup'

/** Everything but the selection props, which depend on whether the item is in a group. */
export type RadioButtonItemBaseProps = Omit<RadioButtonProps, 'checked' | 'onChange' | 'value'> &
  LibrarySpecificProps

/** Inside a RadioButtonGroup pass `value`; standalone pass `checked` and `onChange`. */
export type RadioButtonItemProps = RadioButtonItemBaseProps & SelectionItemState

/** Flattened form of RadioButtonItemProps for compile-time wiring checks. */
export type RadioButtonItemWiringProps = RadioButtonItemBaseProps & SelectionItemStateKeys
