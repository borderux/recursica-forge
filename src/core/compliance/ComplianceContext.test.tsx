import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useCompliance } from './ComplianceContext'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useCompliance', () => {
  it('throws outside ComplianceProvider instead of returning empty results', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => renderHook(() => useCompliance())).toThrow(
      'useCompliance must be used within ComplianceProvider',
    )
  })
})
