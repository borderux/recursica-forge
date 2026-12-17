/**
 * Per-sample type token choices, persisted in localStorage.
 */
import { getVarsStore } from '../../core/store/varsStore'
import { isJsonObject, parseJson, type JsonValue } from '../../core/types/json'

const CHOICES_KEY = 'recursica_type_token_choices'

export type TypeChoices = Record<
  string,
  { family?: string; size?: string; weight?: string; spacing?: string; lineHeight?: string }
>

type TypeChoice = TypeChoices[string]

const CHOICE_FIELDS = ['family', 'size', 'weight', 'spacing', 'lineHeight'] as const

function isTypeChoice(value: JsonValue | undefined): value is TypeChoice {
  return (
    isJsonObject(value) &&
    CHOICE_FIELDS.every((field) => value[field] === undefined || typeof value[field] === 'string')
  )
}

export function readChoices(): TypeChoices {
  const raw = localStorage.getItem(CHOICES_KEY)
  if (!raw) return {}
  const parsed = parseJson(raw)
  if (!isJsonObject(parsed)) return {}
  const choices: TypeChoices = {}
  for (const [key, value] of Object.entries(parsed)) {
    if (isTypeChoice(value)) choices[key] = value
  }
  return choices
}

export function writeChoices(next: TypeChoices) {
  localStorage.setItem(CHOICES_KEY, JSON.stringify(next))
  window.dispatchEvent(new CustomEvent('typeChoicesChanged', { detail: next }))
  // Directly trigger recompute since store no longer listens to typeChoicesChanged
  const store = getVarsStore()
  store.bumpVersion()
  store.recomputeAndApplyAll()
}
