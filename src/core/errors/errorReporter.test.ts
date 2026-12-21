import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  describeReportedError,
  dismissReportedError,
  getReportedErrors,
  reportError,
  subscribeToReportedErrors,
} from './errorReporter'

afterEach(() => {
  getReportedErrors().forEach((report) => dismissReportedError(report.id))
  vi.restoreAllMocks()
})

describe('errorReporter', () => {
  it('keeps each report, writes it to the console and notifies subscribers', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const listener = vi.fn()
    const unsubscribe = subscribeToReportedErrors(listener)

    const error = new Error('stylesheet 404')
    reportError('Loading font "Inter"', error)

    expect(getReportedErrors()).toEqual([
      expect.objectContaining({ context: 'Loading font "Inter"', error }),
    ])
    expect(consoleError).toHaveBeenCalledWith('[Loading font "Inter"]', error)
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it('wraps a thrown value that is not an Error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    reportError('Fetching file', 'timed out')
    expect(getReportedErrors()[0].error.message).toBe('timed out')
  })

  it('removes a dismissed report', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    reportError('First', new Error('a'))
    reportError('Second', new Error('b'))
    dismissReportedError(getReportedErrors()[0].id)
    expect(getReportedErrors().map((report) => report.context)).toEqual(['Second'])
  })

  it('shows a failure once while its message is on screen, and again after it is dismissed', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    reportError('Rendering Dropdown', new Error('Duplicate options'))
    reportError('Unexpected error', new Error('Duplicate options'))
    expect(getReportedErrors().map((report) => report.context)).toEqual(['Rendering Dropdown'])

    dismissReportedError(getReportedErrors()[0].id)
    reportError('Unexpected error', new Error('Duplicate options'))
    expect(getReportedErrors().map((report) => report.context)).toEqual(['Unexpected error'])
  })

  it('describes a report with its context and stack for a bug report', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    reportError('Loading font "Inter"', new Error('stylesheet 404'))
    const text = describeReportedError(getReportedErrors()[0])
    expect(text).toContain('**Loading font "Inter"**')
    expect(text).toContain('stylesheet 404')
  })
})
