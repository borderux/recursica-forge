/**
 * Global opener functions the picker overlays register on `window` while mounted, so any control
 * can open a picker anchored to itself without threading callbacks through the tree.
 */

declare global {
  interface Window {
    /** Registered by ColorTokenPicker: picks a token color for `cssVar` (and `additionalCssVars`). */
    openPicker?: (el: HTMLElement, cssVar: string, additionalCssVars?: string[]) => void
    /** Registered by PaletteSwatchPicker: picks a palette color for `cssVar` / `cssVarsArray`. */
    openPalettePicker?: (
      el: HTMLElement,
      cssVar: string,
      cssVarsArray?: string[],
      opacityCssVar?: string,
      allowNone?: boolean,
      onSelectCallback?: (cssVarName: string) => void,
    ) => void
    /** Registered by OpacityPicker / OpacityPickerOverlay: picks an opacity token for a CSS var or token name. */
    openOpacityPicker?: (el: HTMLElement, targetTokenNameOrCssVar?: string) => void
  }
}

export {}
