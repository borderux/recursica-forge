/**
 * A stylesheet's rules, or null when the sheet comes from another origin (Google Fonts, a CDN)
 * and the browser withholds its rules by throwing a SecurityError. Any other error is rethrown.
 */
export function readableCssRules(sheet: CSSStyleSheet): CSSRuleList | null {
  try {
    return sheet.cssRules
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError') return null
    throw error
  }
}
