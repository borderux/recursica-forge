import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useCssVar, useCssVarsRevision, useRawCssVar } from './useCssVar'

const root = document.documentElement

afterEach(() => {
  root.style.removeProperty('--test-color')
  document.head.querySelectorAll('style[data-test]').forEach((el) => el.remove())
})

async function flushMutations() {
  await act(async () => {
    await Promise.resolve()
  })
}

describe('useCssVar', () => {
  it('returns the fallback when the variable is unset', () => {
    const { result } = renderHook(() => useCssVar('--test-color', 'red'))
    expect(result.current).toBe('red')
  })

  it('re-renders when the root inline style changes', async () => {
    const { result } = renderHook(() => useCssVar('--test-color'))
    root.style.setProperty('--test-color', 'blue')
    await flushMutations()
    expect(result.current).toBe('blue')
  })

  it('re-renders on cssVarsUpdated', () => {
    const { result } = renderHook(() => useCssVar('--test-color'))
    root.style.setProperty('--test-color', 'green')
    act(() => {
      window.dispatchEvent(new CustomEvent('cssVarsUpdated'))
    })
    expect(result.current).toBe('green')
  })
})

describe('useRawCssVar', () => {
  it('reads the uncomputed value from a <style> tag', async () => {
    const { result } = renderHook(() => useRawCssVar('--test-color'))
    const style = document.createElement('style')
    style.dataset.test = ''
    style.textContent = ':root { --test-color: var(--other); }'
    document.head.appendChild(style)
    await flushMutations()
    expect(result.current).toBe('var(--other)')
  })
})

describe('useCssVarsRevision', () => {
  it('advances on every CSS variable change', () => {
    const { result } = renderHook(() => useCssVarsRevision())
    const before = result.current
    act(() => {
      window.dispatchEvent(new CustomEvent('cssVarsReset'))
    })
    expect(result.current).toBeGreaterThan(before)
  })
})
