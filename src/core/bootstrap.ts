import { getVarsStore } from './store/varsStore'
import { validateAllJsonSchemas } from './utils/validateJsonSchemas'
import tokensImport from '../../recursica_tokens.json'
import themeImport from '../../recursica_brand.json'
import uikitImport from '../../recursica_ui-kit.json'
import { expandLayers } from './uikit/expandLayers'
import { isJsonObject, type JsonObject } from './types/json'
// Note: fontUtils is imported dynamically to avoid circular dependencies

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

    // Load stored custom fonts (npm/git sources) and fonts from tokens on startup
    if (typeof window !== 'undefined') {
      // Use dynamic import to avoid circular dependencies
      // Import once and use all needed functions
      import('../modules/type/fontUtils')
        .then(
          async ({
            loadStoredCustomFonts,
            loadFontsFromStore,
            ensureFontLoaded,
            ensureGoogleFontsPreconnect,
          }) => {
            // Ensure preconnect links are added early for performance
            ensureGoogleFontsPreconnect()

            // Load stored custom fonts first (async is fine, but they must load)
            loadStoredCustomFonts().catch((error) => {
              console.warn('[Bootstrap] Failed to load some custom fonts:', error)
            })

            // Load fonts from store FIRST to populate fontUrlMap
            // This MUST complete before recomputeAndApplyAll tries to load fonts
            await loadFontsFromStore().catch((error) => {
              console.warn('[Bootstrap] Failed to load fonts from store:', error)
            })

            // Now trigger recompute which will also load fonts, but fontUrlMap is already populated
            store.recomputeAndApplyAll()

            // Listen for token override changes to load fonts automatically
            window.addEventListener('tokenOverridesChanged', ((ev: CustomEvent<unknown>) => {
              const detail = ev.detail
              if (!isJsonObject(detail)) return

              // Check if a font token was changed
              const tokenName = detail.name
              if (
                tokenName &&
                typeof tokenName === 'string' &&
                (tokenName.startsWith('font/family/') || tokenName.startsWith('font/typeface/'))
              ) {
                const fontValue = detail.value
                if (fontValue && typeof fontValue === 'string' && fontValue.trim()) {
                  ensureFontLoaded(fontValue.trim()).catch((error) => {
                    console.warn(`Failed to load font ${fontValue}:`, error)
                  })
                }
              }

              // Also check all font values in the 'all' object
              const all = detail.all
              if (isJsonObject(all)) {
                Object.entries(all).forEach(([name, value]) => {
                  if (
                    typeof name === 'string' &&
                    (name.startsWith('font/family/') || name.startsWith('font/typeface/'))
                  ) {
                    const fontValue =
                      typeof value === 'string' || typeof value === 'number'
                        ? String(value || '').trim()
                        : ''
                    if (fontValue) {
                      ensureFontLoaded(fontValue).catch((error) => {
                        console.warn(`Failed to load font ${fontValue}:`, error)
                      })
                    }
                  }
                })
              }
            }) as EventListener)
          },
        )
        .catch((error) => {
          console.warn('[Bootstrap] Failed to import fontUtils:', error)
        })
    }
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
