/**
 * Per-sample type token choices, persisted in localStorage.
 */
import { getVarsStore } from '../../core/store/varsStore'

const CHOICES_KEY = 'recursica_type_token_choices'

export type TypeChoices = Record<
  string,
  { family?: string; size?: string; weight?: string; spacing?: string; lineHeight?: string }
>

export function readChoices(): TypeChoices {
  const raw = localStorage.getItem(CHOICES_KEY)
  if (raw) return JSON.parse(raw)
  return {}
}

export function writeChoices(next: TypeChoices) {
  localStorage.setItem(CHOICES_KEY, JSON.stringify(next))
  window.dispatchEvent(new CustomEvent('typeChoicesChanged', { detail: next }))
  // Directly trigger recompute since store no longer listens to typeChoicesChanged
  const store = getVarsStore()
  store.bumpVersion()
  store.recomputeAndApplyAll()
}
