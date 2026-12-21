/**
 * Shown in place of the app when it cannot continue: a startup failure, a crash in a provider
 * above the router, or a crash while a route rendered. Built from plain elements, not adapters,
 * because after a startup failure the theme and store never loaded and the adapters have nothing
 * to style them with.
 */

import { Component, type ReactNode } from 'react'
import { useRouteError } from 'react-router-dom'
import { createBugReport } from './utils/bugReport'
import { clearSavedData } from './utils/clearSavedData'

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value))
}

export function FatalErrorScreen({ error }: { error: Error }) {
  const details = error.stack ?? error.message
  return (
    <main
      role="alert"
      style={{ maxWidth: 720, margin: '64px auto', padding: 24, fontFamily: 'system-ui' }}
    >
      <h1 style={{ fontSize: 24 }}>Forge stopped because of an error</h1>
      <p>{error.message}</p>
      <p style={{ display: 'flex', gap: 12 }}>
        <button
          type="button"
          onClick={() =>
            createBugReport({ heading: 'Error', body: ['```', details, '```'].join('\n') })
          }
        >
          Report bug
        </button>
        <button type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </p>
      <details style={{ marginBottom: 16 }}>
        <summary style={{ cursor: 'pointer' }}>Reload doesn't help? Clear saved data</summary>
        <p>
          If saved data is what fails to load, clearing it lets Forge start again with the default
          theme. This deletes everything Forge keeps in this browser: your unexported changes,
          imported files, added fonts, settings and GitHub sign-in. It cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => {
            clearSavedData()
            window.location.reload()
          }}
        >
          Clear saved data and reload
        </button>
      </details>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{details}</pre>
    </main>
  )
}

/** The router's errorElement: the error a route threw while loading or rendering. */
export function RouteErrorScreen() {
  return <FatalErrorScreen error={toError(useRouteError())} />
}

/** Catches what a provider above the router throws while rendering; routes have RouteErrorScreen. */
export class RootErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: unknown) {
    return { error: toError(error) }
  }

  render() {
    return this.state.error ? <FatalErrorScreen error={this.state.error} /> : this.props.children
  }
}
