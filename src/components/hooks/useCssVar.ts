/**
 * Reactive CSS variable reads.
 *
 * Every hook here subscribes to one shared source, `core/css/cssVarStore`: mutations of the
 * root's inline style or of <head>, and the app's CSS var events, bump a revision and re-render
 * the subscribed components. Reading a variable
 * through these hooks is how a component re-renders when that variable changes; there is no
 * need for a local counter state or a hand-written listener effect.
 */

import { useSyncExternalStore } from 'react'
import { getCssVarsRevision, subscribeToCssVars as subscribe } from '../../core/css/cssVarStore'

/** Snapshots are cached per revision, so re-rendering without a change does not re-read the DOM. */
const snapshots = new Map<string, { revision: number; value: string }>()

function cachedRead(key: string, read: () => string): string {
  const cached = snapshots.get(key)
  const revision = getCssVarsRevision()
  if (cached && cached.revision === revision) return cached.value
  const value = read()
  snapshots.set(key, { revision, value })
  return value
}

/**
 * Reads a CSS variable synchronously (non-reactive)
 */
export function readCssVar(varName: string, fallback?: string): string {
  const computed = getComputedStyle(document.documentElement)
  return computed.getPropertyValue(varName).trim() || fallback || ''
}

/** Reads a variable's raw, uncomputed value: the root's inline style, then the last <style> rule. */
function readRawCssVar(varName: string, fallback?: string): string {
  const inlineValue = document.documentElement.style.getPropertyValue(varName)
  if (inlineValue !== '') return inlineValue.trim()

  const styleElements = Array.from(document.querySelectorAll('style')).reverse()
  for (const style of styleElements) {
    if (!style.textContent) continue
    const regex = new RegExp(`${varName}\\s*:\\s*([^;}]+)`, 'g')
    let match
    let lastMatch
    while ((match = regex.exec(style.textContent)) !== null) {
      lastMatch = match[1]
    }
    if (lastMatch) return lastMatch.replace(/\/\*[\s\S]*?\*\//g, '').trim()
  }

  return fallback || ''
}

/** The computed value of a CSS variable on the root element; re-renders when it changes. */
export function useCssVar(varName: string, fallback?: string): string {
  return useSyncExternalStore(subscribe, () =>
    cachedRead(`computed|${varName}|${fallback ?? ''}`, () => readCssVar(varName, fallback)),
  )
}

/** The raw, uncomputed value of a CSS variable (e.g. `var(--x)`); re-renders when it changes. */
export function useRawCssVar(varName: string, fallback?: string): string {
  return useSyncExternalStore(subscribe, () =>
    cachedRead(`raw|${varName}|${fallback ?? ''}`, () => readRawCssVar(varName, fallback)),
  )
}

/**
 * Subscribes the calling component to every CSS variable change. Call it from a component that
 * reads many variables during render through plain functions (such as `readCssVar` from
 * `core/css/readCssVar`), and read them directly in render rather than inside `useMemo`: a memo
 * cannot see that the DOM changed, and listing this revision as a dependency it never reads is
 * the stale-read pattern this hook replaces.
 */
export function useCssVarsRevision(): number {
  return useSyncExternalStore(subscribe, getCssVarsRevision)
}
