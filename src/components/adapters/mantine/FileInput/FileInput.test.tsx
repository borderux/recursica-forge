import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import type { RecursicaFileUploadItem } from '@recursica/adapter-mantine-v8'
import FileInput from './FileInput'

type CapturedProps = {
  files: RecursicaFileUploadItem[]
  onFilesAdded: (files: File[]) => void
  onFileRemove: (id: string) => void
}

let captured: CapturedProps | null = null

vi.mock('@recursica/adapter-mantine-v8', () => ({
  FileInput: (props: CapturedProps) => {
    captured = props
    return null
  },
}))

function lastProps(): CapturedProps {
  if (!captured) throw new Error('The library FileInput was not rendered')
  return captured
}

const file = (name: string, size = 3, lastModified = 1) =>
  new File(['x'.repeat(size)], name, { lastModified })

describe('Mantine FileInput wrapper', () => {
  beforeEach(() => {
    captured = null
  })

  it('does not add a file that is already in the list', () => {
    const a = file('a.txt')
    const onChange = vi.fn()
    render(<FileInput multiple value={[a]} onChange={onChange} />)

    lastProps().onFilesAdded([file('a.txt')])

    expect(onChange).not.toHaveBeenCalled()
  })

  it('adds only the new files from a mixed selection, once each', () => {
    const a = file('a.txt')
    const b = file('b.txt')
    const onChange = vi.fn()
    render(<FileInput multiple value={[a]} onChange={onChange} />)

    lastProps().onFilesAdded([file('a.txt'), b, file('b.txt')])

    expect(onChange).toHaveBeenCalledWith([a, b])
  })

  it('keeps two different files that share a name, and removes only the one asked for', () => {
    const first = file('report.pdf', 3, 1)
    const second = file('report.pdf', 5, 2)
    const onChange = vi.fn()
    const { rerender } = render(<FileInput multiple value={[first]} onChange={onChange} />)

    lastProps().onFilesAdded([second])
    expect(onChange).toHaveBeenLastCalledWith([first, second])

    rerender(<FileInput multiple value={[first, second]} onChange={onChange} />)
    const ids = lastProps().files.map((item) => item.id)
    expect(new Set(ids).size).toBe(2)

    lastProps().onFileRemove(ids[0] as string)
    expect(onChange).toHaveBeenLastCalledWith([second])
  })

  it('replaces the file in single mode, even with the same file', () => {
    const a = file('a.txt')
    const onChange = vi.fn()
    render(<FileInput value={a} onChange={onChange} />)

    const again = file('a.txt')
    lastProps().onFilesAdded([again])

    expect(onChange).toHaveBeenCalledWith(again)
  })
})
