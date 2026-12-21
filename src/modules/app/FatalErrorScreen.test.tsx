import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { FatalErrorScreen, RootErrorBoundary } from './FatalErrorScreen'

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

describe('FatalErrorScreen', () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('clears saved data and reloads from the recovery button', () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, reload })
    localStorage.setItem('recursica_fonts', 'not json')

    render(<FatalErrorScreen error={new Error('recursica_fonts is not a list of fonts')} />)
    fireEvent.click(screen.getByText('Clear saved data and reload'))

    expect(localStorage.getItem('recursica_fonts')).toBeNull()
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
