import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { RootErrorBoundary } from './FatalErrorScreen'

function Thrower(): never {
  throw new Error('Provider exploded')
}

describe('RootErrorBoundary', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders its children when nothing throws', () => {
    render(
      <RootErrorBoundary>
        <p>App</p>
      </RootErrorBoundary>,
    )
    expect(screen.getByText('App')).toBeTruthy()
  })

  it('shows the fatal error screen when a child throws while rendering', () => {
    // React logs the caught render error; keep the test output clean.
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <RootErrorBoundary>
        <Thrower />
      </RootErrorBoundary>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Forge stopped because of an error')
    expect(screen.getByText('Provider exploded')).toBeTruthy()
  })
})
