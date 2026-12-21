/**
 * Removes everything Forge keeps in this browser's localStorage: every key whose name starts
 * with `recursica` (`recursica_…`, `recursica-…` and `recursica:…`). That covers edited and
 * imported JSON, fonts, preferences, the GitHub sign-in and the adapter choice.
 *
 * Used by the fatal error screen to recover from corrupt saved data. It does not go through the
 * store, because the store may be what failed to load.
 */
export function clearSavedData(): string[] {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith('recursica')) keys.push(key)
  }
  keys.forEach((key) => localStorage.removeItem(key))
  return keys
}
