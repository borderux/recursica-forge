/**
 * The single source components subscribe to for CSS variable changes.
 *
 * Changes are picked up while anything is subscribed: a MutationObserver on the root element's
 * inline style and on <head> (where generated <style> tags live), plus the app's `cssvarchange` /
 * `cssVarsUpdated` / `cssVarsReset` events. The observer batches a burst of writes into one
 * notification, so bulk updates re-render subscribers once. That notification arrives after the
 * event that caused it, so a text input bound to a variable keeps its own draft while focused.
 * Read it through the hooks in `components/hooks/useCssVar`.
 */

const CSS_VAR_EVENTS = ['cssvarchange', 'cssVarsUpdated', 'cssVarsReset'] as const

const listeners = new Set<() => void>()
let revision = 0
let disconnect: (() => void) | null = null

function notifyCssVarsChanged() {
  revision++
  listeners.forEach((listener) => listener())
}

function connect() {
  const observer = new MutationObserver(notifyCssVarsChanged)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
  observer.observe(document.head, { childList: true, subtree: true, characterData: true })
  CSS_VAR_EVENTS.forEach((name) => window.addEventListener(name, notifyCssVarsChanged))
  return () => {
    observer.disconnect()
    CSS_VAR_EVENTS.forEach((name) => window.removeEventListener(name, notifyCssVarsChanged))
  }
}

export function subscribeToCssVars(listener: () => void) {
  listeners.add(listener)
  if (!disconnect) disconnect = connect()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && disconnect) {
      disconnect()
      disconnect = null
    }
  }
}

export function getCssVarsRevision() {
  return revision
}
