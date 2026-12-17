/**
 * useSelectionItem: how an item resolves its checked state inside a group and standalone,
 * and that it rejects props that don't match where it is rendered.
 */

import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  SelectionGroupContext,
  useSelectionItem,
  type SelectionGroupContextValue,
  type SelectionItemStateKeys,
} from './selectionGroup'

function inGroup(group: SelectionGroupContextValue) {
  return ({ children }: { children: ReactNode }) => (
    <SelectionGroupContext.Provider value={group}>{children}</SelectionGroupContext.Provider>
  )
}

function resolve(
  state: SelectionItemStateKeys,
  group?: SelectionGroupContextValue,
  item = 'CheckboxItem',
  groupName: 'CheckboxGroup' | 'SwitchGroup' | 'RadioButtonGroup' = 'CheckboxGroup',
) {
  return renderHook(() => useSelectionItem(item, groupName, state), {
    wrapper: group ? inGroup(group) : undefined,
  }).result.current
}

describe('useSelectionItem', () => {
  describe('in a multi-select group', () => {
    it('is checked when the group value lists it', () => {
      const group = { group: 'CheckboxGroup' as const, value: ['a', 'b'], onChange: vi.fn() }
      expect(resolve({ value: 'a' }, group).checked).toBe(true)
      expect(resolve({ value: 'c' }, group).checked).toBe(false)
    })

    it('adds its value to the group when checked', () => {
      const onChange = vi.fn()
      resolve({ value: 'c' }, { group: 'CheckboxGroup', value: ['a'], onChange }).onChange(true)
      expect(onChange).toHaveBeenCalledWith(['a', 'c'])
    })

    it('removes its value from the group when unchecked', () => {
      const onChange = vi.fn()
      resolve({ value: 'a' }, { group: 'CheckboxGroup', value: ['a', 'b'], onChange }).onChange(
        false,
      )
      expect(onChange).toHaveBeenCalledWith(['b'])
    })
  })

  describe('in a radio group', () => {
    const radio = (value: string | null, onChange = vi.fn()) => ({
      group: 'RadioButtonGroup' as const,
      value,
      onChange,
    })

    it('is checked only when it is the group value', () => {
      expect(
        resolve({ value: 'a' }, radio('a'), 'RadioButtonItem', 'RadioButtonGroup').checked,
      ).toBe(true)
      expect(
        resolve({ value: 'b' }, radio('a'), 'RadioButtonItem', 'RadioButtonGroup').checked,
      ).toBe(false)
      expect(
        resolve({ value: 'a' }, radio(null), 'RadioButtonItem', 'RadioButtonGroup').checked,
      ).toBe(false)
    })

    it('selects its value when checked', () => {
      const onChange = vi.fn()
      resolve({ value: 'b' }, radio('a', onChange), 'RadioButtonItem', 'RadioButtonGroup').onChange(
        true,
      )
      expect(onChange).toHaveBeenCalledWith('b')
    })
  })

  describe('standalone', () => {
    it('uses its own checked and onChange', () => {
      const onChange = vi.fn()
      const resolved = resolve({ checked: true, onChange })
      expect(resolved).toMatchObject({ inGroup: false, checked: true })
      resolved.onChange(false)
      expect(onChange).toHaveBeenCalledWith(false)
    })
  })

  describe('misuse', () => {
    const group = { group: 'CheckboxGroup' as const, value: [], onChange: vi.fn() }

    it('throws for an item in a group with checked instead of value', () => {
      expect(() => resolve({ checked: true, onChange: vi.fn() }, group)).toThrow(/needs a `value`/)
    })

    it('throws for an item in a group with both value and checked', () => {
      expect(() => resolve({ value: 'a', checked: true }, group)).toThrow(/needs a `value`/)
    })

    it('throws for a standalone item without checked', () => {
      expect(() => resolve({ value: 'a' })).toThrow(/needs `checked` and `onChange`/)
    })

    it('throws for an item inside a different kind of group', () => {
      expect(() => resolve({ value: 'a' }, group, 'SwitchItem', 'SwitchGroup')).toThrow(
        /can't be placed inside a CheckboxGroup/,
      )
    })
  })
})
