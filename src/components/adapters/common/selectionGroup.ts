/**
 * Selection groups — shared context
 *
 * CheckboxGroup, SwitchGroup and RadioButtonGroup own their selection: the group holds the
 * value (a list of item values, or the one selected value for radios) and each item inside it
 * identifies itself with `value`. This is the model real Mantine uses (`Checkbox.Group`,
 * `Switch.Group`, `Radio.Group`), where an item inside a group has its `checked` derived from
 * the group and its own `onChange` ignored.
 *
 * Items also work standalone, outside any group, with their own `checked` / `onChange`.
 *
 * Each kit's group provides `SelectionGroupContext`; each kit's item calls
 * `useSelectionItem`, which resolves the item's state in either mode and throws on a mix of
 * the two — an item inside a group with `checked` instead of `value` would otherwise render,
 * silently stuck, because the group overrides it.
 */

import { createContext, useContext } from 'react'

export type MultiSelectionGroupName = 'CheckboxGroup' | 'SwitchGroup'
export type SelectionGroupName = MultiSelectionGroupName | 'RadioButtonGroup'

export type SelectionGroupContextValue =
  | { group: MultiSelectionGroupName; value: string[]; onChange: (value: string[]) => void }
  | { group: 'RadioButtonGroup'; value: string | null; onChange: (value: string) => void }

export const SelectionGroupContext = createContext<SelectionGroupContextValue | undefined>(
  undefined,
)

/** The item's selection props: `value` inside a group, `checked` + `onChange` standalone. */
export type SelectionItemState =
  | { value: string; checked?: never; onChange?: never }
  | { checked: boolean; onChange: (checked: boolean) => void; value?: never }

/** `SelectionItemState` flattened, for `AssertWired` (which only sees keys common to a union). */
export type SelectionItemStateKeys = {
  value?: string
  checked?: boolean
  onChange?: (checked: boolean) => void
}

export type ResolvedSelectionItem =
  | { inGroup: true; value: string; checked: boolean; onChange: (checked: boolean) => void }
  | { inGroup: false; checked: boolean; onChange: (checked: boolean) => void }

/**
 * Resolves an item's checked state and change handler from its group, or from its own props
 * when standalone. Throws when the props don't match where the item is rendered.
 */
export function useSelectionItem(
  itemName: string,
  groupName: SelectionGroupName,
  state: SelectionItemStateKeys,
): ResolvedSelectionItem {
  const group = useContext(SelectionGroupContext)

  if (!group) {
    if (state.value !== undefined || state.checked === undefined || !state.onChange) {
      throw new Error(
        `${itemName} outside a ${groupName} needs \`checked\` and \`onChange\` (and no \`value\`).`,
      )
    }
    return { inGroup: false, checked: state.checked, onChange: state.onChange }
  }

  if (group.group !== groupName) {
    throw new Error(`${itemName} can't be placed inside a ${group.group}.`)
  }
  if (state.value === undefined || state.checked !== undefined || state.onChange) {
    throw new Error(
      `${itemName} inside a ${groupName} needs a \`value\`; the group owns \`checked\` and \`onChange\`.`,
    )
  }

  const itemValue = state.value
  if (group.group === 'RadioButtonGroup') {
    return {
      inGroup: true,
      value: itemValue,
      checked: group.value === itemValue,
      onChange: (checked) => {
        if (checked) group.onChange(itemValue)
      },
    }
  }
  return {
    inGroup: true,
    value: itemValue,
    checked: group.value.includes(itemValue),
    onChange: (checked) =>
      group.onChange(
        checked ? [...group.value, itemValue] : group.value.filter((v) => v !== itemValue),
      ),
  }
}
