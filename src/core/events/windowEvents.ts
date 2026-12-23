/**
 * Detail types of the app's custom window events that listeners read. Declaring them on
 * `WindowEventMap` types every `window.addEventListener` for these names, so listeners need no
 * casts. Senders are not checked: `dispatchEvent` accepts any `Event`, so whoever builds a
 * `CustomEvent` with one of these names must give it a matching detail. A `CustomEvent` sent
 * without a detail has `null`.
 */
import type { GlobalRefConflict } from '../css/globalRefInterceptor'
import type { OnToneConflict } from '../css/onToneInterceptor'

/** Which CSS variables changed; `null` when the sender does not say. */
export type CssVarsUpdatedDetail = { cssVars?: string[]; reset?: boolean } | null

/** A token change (`name`, `value`) or a reset of every token (`all`, `reset`). */
export interface TokenOverridesChangedDetail {
  /** The changed token, as `group/name`. */
  name?: string
  value?: number | string
  /** Token values after a reset or bulk change, keyed by token name. */
  all?: object
  reset?: boolean
  /** Tells listeners that rebuild from the tokens not to. */
  skipRebuild?: boolean
}

export interface PalettePrimaryLevelChangedDetail {
  paletteKey?: string
  allPalettes?: boolean
  mode?: string
  reset?: boolean
  level?: string | number
}

declare global {
  interface WindowEventMap {
    cssVarsUpdated: CustomEvent<CssVarsUpdatedDetail>
    tokenOverridesChanged: CustomEvent<TokenOverridesChangedDetail>
    palettePrimaryLevelChanged: CustomEvent<PalettePrimaryLevelChangedDetail | null>
    /** Family display names keyed by family; `null` after a reset. */
    familyNamesChanged: CustomEvent<Record<string, string> | null>
    globalRefConflict: CustomEvent<GlobalRefConflict>
    onToneConflict: CustomEvent<OnToneConflict>
  }
}
