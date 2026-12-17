/**
 * CheckboxItem — common types
 *
 * Single source of truth for the CheckboxItem prop vocabulary, shared by the dispatcher
 * (`adapters/CheckboxItem.tsx`) and the per-library wrapper (`adapters/mantine/CheckboxItem`).
 */

import type { CheckboxProps } from './Checkbox'
import type { LibrarySpecificProps } from '../../registry/types'
import type { SelectionItemState, SelectionItemStateKeys } from './selectionGroup'

/** Everything but the selection props, which depend on whether the item is in a group. */
export type CheckboxItemBaseProps = Omit<CheckboxProps, 'checked' | 'onChange'> &
  LibrarySpecificProps

/** Inside a CheckboxGroup pass `value`; standalone pass `checked` and `onChange`. */
export type CheckboxItemProps = CheckboxItemBaseProps & SelectionItemState

/** Flattened form of CheckboxItemProps for compile-time wiring checks. */
export type CheckboxItemWiringProps = CheckboxItemBaseProps & SelectionItemStateKeys
