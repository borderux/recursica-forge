declare global {
  interface Window {
    /**
     * Font family → Google Fonts stylesheet URL. Filled synchronously by the vars store so
     * `ensureFontLoaded` (src/modules/type/fontUtils.ts) can find a URL before its own map loads.
     */
    __fontUrlMap?: Map<string, string>
  }
}

export {}
