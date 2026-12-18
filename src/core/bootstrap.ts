import { getVarsStore } from './store/varsStore'
import { validateAllJsonSchemas } from './utils/validateJsonSchemas'
import tokensImport from '../../recursica_tokens.json'
import themeImport from '../../recursica_brand.json'
import uikitImport from '../../recursica_ui-kit.json'
import { expandLayers } from './uikit/expandLayers'
import { type JsonObject } from './types/json'
import { reportError } from './errors/errorReporter'

// Initialize the store and compute/apply initial CSS vars before React mounts
export function bootstrapTheme() {
  try {
    // Set initial theme mode and layer data attributes
    if (typeof window !== 'undefined') {
      const savedMode = localStorage.getItem('theme-mode') as 'light' | 'dark' | null
      const initialMode = savedMode ?? 'light'
      document.documentElement.setAttribute('data-theme-mode', initialMode)
      // Set data-recursica-theme for CSS scoping (matches data-theme-mode)
      document.documentElement.setAttribute('data-recursica-theme', initialMode)
      // Set data-recursica-layer to 0 by default (always 0 on root)
      document.documentElement.setAttribute('data-recursica-layer', '0')
    }

    // Validate JSON schemas before initializing store
    const theme: JsonObject = themeImport.brand ? themeImport : { brand: themeImport }
    // Validation runs on the expanded ui-kit, so the rule is unchanged: every layer must resolve
    // to a value. Writing a property once instead of four times cannot skip that check.
    validateAllJsonSchemas(theme, tokensImport, expandLayers(uikitImport))

    const store = getVarsStore()

    // Load stored custom fonts (npm/git sources) and the font store's fonts, then recompute.
    // fontUtils is imported dynamically to avoid a circular dependency.
    import('../modules/type/fontUtils')
      .then(({ loadStoredCustomFonts, loadFontsFromStore, ensureGoogleFontsPreconnect }) => {
        ensureGoogleFontsPreconnect()
        // Both report each font that fails on its own
        void loadStoredCustomFonts()
        // Fills fontUrlMap, which recomputeAndApplyAll reads when it loads fonts
        loadFontsFromStore()
        store.recomputeAndApplyAll()
      })
      .catch((error: unknown) => reportError('Loading fonts', error))
  } catch (error) {
    // Log validation errors but don't crash the app in production
    if (process.env.NODE_ENV === 'development') {
      console.error('[Bootstrap] Schema validation failed:', error)
      throw error
    } else {
      console.error('[Bootstrap] Schema validation failed (non-fatal):', error)
    }
  }
}
