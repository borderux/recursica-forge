/**
 * Props the local adapter used to drop: the Dropdown dispatcher never passed `disabled` or the
 * edit-icon props, the Dropdown component never used them, and the DatePicker ignored
 * `dateFormat`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'

type LabelProps = {
  children?: ReactNode
  editIcon?: ReactNode
  editIconTitle?: string
  onEditIconClick?: (e: React.MouseEvent) => void
}

const labels: LabelProps[] = []
vi.mock('./dispatch/Label', () => ({
  Label: (props: LabelProps) => {
    labels.push(props)
    return <label>{props.children}</label>
  },
}))

// The DatePicker's input is the Popover's trigger; render the trigger, not the calendar.
vi.mock('./dispatch/Popover', () => ({
  Popover: ({ children }: { children?: ReactNode }) => <>{children}</>,
}))

let dispatched: Record<string, unknown> | null = null
vi.mock('../../hooks/useComponent', () => ({
  useComponent: () => (props: Record<string, unknown>) => {
    dispatched = props
    return null
  },
}))

const { default: LocalDropdown } = await import('./Dropdown/Dropdown')
const { default: LocalDatePicker } = await import('./DatePicker/DatePicker')
const { Dropdown: DropdownDispatcher } = await import('./dispatch/Dropdown')

const items = [{ value: 'a', label: 'A' }]

const renderMantine = (ui: ReactElement) => render(<MantineProvider>{ui}</MantineProvider>)

describe('local adapter field props', () => {
  beforeEach(() => {
    labels.length = 0
    dispatched = null
  })

  it('the Dropdown dispatcher passes disabled and the edit-icon props on', () => {
    const onEditIconClick = vi.fn()
    render(
      <DropdownDispatcher
        items={items}
        disabled
        editIcon={<span>icon</span>}
        editIconTitle="Edit global variable"
        onEditIconClick={onEditIconClick}
      />,
    )
    expect(dispatched).toMatchObject({
      disabled: true,
      editIconTitle: 'Edit global variable',
      onEditIconClick,
    })
    expect(dispatched?.editIcon).toBeTruthy()
  })

  it('a disabled Dropdown cannot be opened', () => {
    renderMantine(<LocalDropdown items={items} label="Font" disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('the Dropdown gives its label the edit icon', () => {
    const onEditIconClick = vi.fn()
    renderMantine(
      <LocalDropdown
        items={items}
        label="Font"
        editIcon={<span>icon</span>}
        editIconTitle="Edit global variable"
        onEditIconClick={onEditIconClick}
      />,
    )
    expect(labels.at(-1)).toMatchObject({ editIconTitle: 'Edit global variable', onEditIconClick })
    expect(labels.at(-1)?.editIcon).toBeTruthy()
  })

  it('the DatePicker formats its value with dateFormat', () => {
    const date = new Date(2026, 0, 5)
    const shown = (dateFormat?: string) => {
      cleanup()
      const { container } = renderMantine(<LocalDatePicker value={date} dateFormat={dateFormat} />)
      return container.querySelector<HTMLInputElement>('input.recursica-date-picker-input')?.value
    }
    expect(shown()).toBe('01 / 05 / 26')
    expect(shown('YYYY-MM-DD')).toBe('2026-01-05')
    expect(shown('D/M/YY')).toBe('5/1/26')
  })
})
