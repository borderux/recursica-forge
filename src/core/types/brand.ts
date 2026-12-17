/**
 * Accessors for the brand document (recursica_brand.json), which may arrive with or without its
 * top-level `brand` wrapper, and with per-mode values under `brand.modes` or (legacy) directly
 * under `brand`.
 */

import { objectAt, type JsonObject, type JsonValue } from './json'

/** `theme.brand` when the document is wrapped, otherwise the document itself. */
export function brandRoot(theme: JsonValue | undefined): JsonObject | undefined {
  return objectAt(theme, 'brand') ?? objectAt(theme)
}

/** The object holding `light` / `dark`: `brand.modes`, or the brand root for the legacy shape. */
export function brandModes(theme: JsonValue | undefined): JsonObject | undefined {
  const root = brandRoot(theme)
  return objectAt(root, 'modes') ?? root
}
