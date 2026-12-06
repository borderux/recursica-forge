/**
 * SwitchItem — common types
 *
 * Single source of truth for the SwitchItem prop vocabulary, shared by the dispatcher
 * (`adapters/SwitchItem.tsx`) and the per-library wrapper (`adapters/mantine/SwitchItem`).
 */

import type { SwitchProps } from './Switch'
import type { LibrarySpecificProps } from '../../registry/types'
import type { SelectionItemState, SelectionItemStateKeys } from './selectionGroup'

/** Everything but the selection props, which depend on whether the item is in a group. */
export type SwitchItemBaseProps = Omit<SwitchProps, 'checked' | 'onChange'> & {
    label?: React.ReactNode
} & LibrarySpecificProps

/** Inside a SwitchGroup pass `value`; standalone pass `checked` and `onChange`. */
export type SwitchItemProps = SwitchItemBaseProps & SelectionItemState

/** Flattened form of SwitchItemProps for compile-time wiring checks. */
export type SwitchItemWiringProps = SwitchItemBaseProps & SelectionItemStateKeys
