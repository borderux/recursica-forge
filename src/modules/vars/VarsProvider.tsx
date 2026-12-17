import React, { useEffect, useMemo, useState } from 'react'
import { getVarsStore } from '../../core/store/varsStore'
import { buildPaletteVars } from '../../core/resolvers/palettes'
import { VarsContext, type ResolvedTheme, type VarsContextValue } from './VarsContext'

export function VarsProvider({ children }: { children: React.ReactNode }) {
  // Ensure store is initialized before using it
  const store = useMemo(() => getVarsStore(), [])
  const [state, setState] = useState(() => store.getState())

  // Strip cache-bust param from URL after reloadFromFile()
  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (url.searchParams.has('_cb')) {
      url.searchParams.delete('_cb')
      const cleanUrl = url.pathname + (url.search || '') + url.hash
      window.history.replaceState(null, '', cleanUrl)
    }
  }, [])

  useEffect(() => {
    return store.subscribe(() => {
      const newState = store.getState()
      // Only update React state if actual data changed, not just version
      // bumpVersion() creates a new state object but keeps the same references for
      // tokens, theme, uikit, palettes, and elevation, so we can skip the update
      // to prevent unnecessary re-renders of all consumers
      setState((prevState) => {
        const elevationChanged = prevState.elevation !== newState.elevation
        if (
          prevState.tokens !== newState.tokens ||
          prevState.theme !== newState.theme ||
          prevState.uikit !== newState.uikit ||
          prevState.palettes !== newState.palettes ||
          elevationChanged
        ) {
          return newState
        }
        // Data hasn't changed (only version changed), return previous state to prevent re-render
        return prevState
      })
    })
  }, [store])

  const resolvedTheme: ResolvedTheme = useMemo(
    () => ({
      light: buildPaletteVars(state.tokens, state.theme, 'Light'),
      dark: buildPaletteVars(state.tokens, state.theme, 'Dark'),
    }),
    [state.tokens, state.theme],
  )

  const value = useMemo<VarsContextValue>(() => {
    return {
      tokens: state.tokens,
      setTokens: (next) => store.setTokens(next),
      updateToken: (tokenName: string, value: string | number) =>
        store.updateToken(tokenName, value),
      theme: state.theme,
      setTheme: (next) => store.setTheme(next),
      uikit: state.uikit,
      setUiKit: (next) => store.setUiKit(next),
      resolvedTheme,
      palettes: state.palettes,
      setPalettes: (next) => store.setPalettes(next),
      elevation: state.elevation,
      setElevation: (next) => store.setElevation(next),
      updateElevation: (mutator) => store.updateElevation(mutator),
      structure: store.structure,
      resetAll: (toOriginal) => store.resetAll(toOriginal),
      recomputeAndApplyAll: () => store.recomputeAndApplyAll(),
      undo: () => store.undo(),
      redo: () => store.redo(),
    }
  }, [state, resolvedTheme, store])

  return <VarsContext.Provider value={value}>{children}</VarsContext.Provider>
}
