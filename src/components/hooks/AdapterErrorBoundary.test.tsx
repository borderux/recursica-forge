import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { AdapterErrorBoundary } from './AdapterErrorBoundary'
import { dismissReportedError, getReportedErrors } from '../../core/errors/errorReporter'

function Thrower(): never {
  throw new Error('items is not iterable')
}

afterEach(() => {
  cleanup()
  getReportedErrors().forEach((report) => dismissReportedError(report.id))
  vi.restoreAllMocks()
})

describe('AdapterErrorBoundary', () => {
  it('replaces the broken component with a marker and reports the error', () => {
    // React and the reporter both write the caught error to the console.
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { container } = render(
      <AdapterErrorBoundary componentName="SegmentedControl">
        <Thrower />
      </AdapterErrorBoundary>,
    )

    expect(
      container.querySelector('[data-adapter-error="SegmentedControl"]')?.textContent,
    ).toContain('items is not iterable')
    expect(getReportedErrors()).toEqual([
      expect.objectContaining({
        context: 'Rendering SegmentedControl from @recursica/adapter-mantine-v8',
      }),
    ])
  })
})
