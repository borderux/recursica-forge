// Color naming utilities using NTC (Name That Color)

import { fallbackHueNameFromHex, toTitleCase } from '../tokens/colors/colorUtils'

let ntcReadyPromise: Promise<boolean> | null = null

/** Loads ntc.js from its CDN. Resolves false when the script cannot be fetched (offline, blocked). */
function ensureNtcLoaded(): Promise<boolean> {
  if ((window as any).ntc) return Promise.resolve(true)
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

export async function getNtcName(hex: string): Promise<string> {
  if (await ensureNtcLoaded()) {
    const res = (window as any).ntc.name(hex)
    if (Array.isArray(res) && typeof res[1] === 'string') return res[1]
  }
  return hex.toUpperCase()
}

export async function getFriendlyNamePreferNtc(hex: string): Promise<string> {
  const label = await getNtcName(hex)
  if (label && label.trim() && !/^#/.test(label)) return toTitleCase(label.trim())
  return toTitleCase(fallbackHueNameFromHex(hex))
}
