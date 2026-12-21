// Color naming utilities using NTC (Name That Color)

import { fallbackHueNameFromHex, toTitleCase } from '../tokens/colors/colorUtils'

declare global {
  interface Window {
    /** Name That Color, loaded from its CDN by `ensureNtcLoaded`. `name` returns `[hex, name, exact]`. */
    ntc?: { name: (hex: string) => unknown }
  }
}

let ntcReadyPromise: Promise<boolean> | null = null

/** Loads ntc.js from its CDN once. Resolves false when the script cannot be fetched (offline, blocked). */
export function ensureNtcLoaded(): Promise<boolean> {
  if (window.ntc) return Promise.resolve(true)
  if (ntcReadyPromise) return ntcReadyPromise
  ntcReadyPromise = new Promise<boolean>((resolve) => {
    const s = document.createElement('script')
    s.src = 'https://chir.ag/projects/ntc/ntc.js'
    s.async = true
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.head.appendChild(s)
  })
  return ntcReadyPromise
}

/** The ntc name for `hex`, or null when ntc.js cannot be loaded or gives no name. */
export async function getNtcName(hex: string): Promise<string | null> {
  if (!(await ensureNtcLoaded())) return null
  if (!window.ntc) throw new Error('ntc.js loaded but did not define window.ntc')
  const res = window.ntc.name(hex)
  return Array.isArray(res) && typeof res[1] === 'string' && res[1] ? res[1] : null
}

export async function getFriendlyNamePreferNtc(hex: string): Promise<string> {
  const label = await getNtcName(hex)
  if (label && label.trim() && !/^#/.test(label)) return toTitleCase(label.trim())
  return toTitleCase(fallbackHueNameFromHex(hex))
}
