/**
 * Elevation Color Mirror
 *
 * Persists whether elevation shadow-color changes should be mirrored
 * across both light and dark modes simultaneously (locked) or applied
 * to the current theme mode only (unlocked).
 *
 * Default: unlocked (changes apply to current mode only).
 */

const KEY = 'recursica_elevation_color_mirror'

export function getElevationColorMirror(): boolean {
  return localStorage.getItem(KEY) === 'true'
}

export function setElevationColorMirror(mirrored: boolean): void {
  if (mirrored) {
    localStorage.setItem(KEY, 'true')
  } else {
    localStorage.removeItem(KEY)
  }
}

export function clearElevationColorMirror(): void {
  localStorage.removeItem(KEY)
}
