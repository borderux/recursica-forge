/**
 * Utility functions for converting component names to/from URL slugs
 */

/**
 * Convert a component display name to a URL slug (lowercase with hyphens)
 * Examples:
 * - "Button" → "button"
 * - "Text field" → "text-field"
 * - "Date picker" → "date-picker"
 */
export function componentNameToSlug(name: string): string {
  // Special cases for combined component names
  if (name === 'Hover card / Popover') return 'hover-card'

  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}

/**
 * Convert a URL slug back to a component display name
 * Examples:
 * - "button" → "Button"
 * - "text-field" → "Text field"
 * - "date-picker" → "Date picker"
 * - "menu-item" → "Menu item"
 */
export function slugToComponentName(slug: string): string {
  // Special cases for combined component names
  if (slug === 'hover-card' || slug === 'popover') return 'Hover card / Popover'

  const words = slug.split('-')
  return words
    .map(
      (word, index) =>
        index === 0
          ? word.charAt(0).toUpperCase() + word.slice(1) // First word: capitalize first letter
          : word.toLowerCase(), // Subsequent words: lowercase
    )
    .join(' ')
}

/** recursica_ui-kit.json keys whose component page lives at a different slug. */
const UIKIT_KEY_PAGE_SLUGS: Record<string, string> = {
  'checkbox-item': 'checkbox-group-item',
  'radio-button': 'radio',
  'radio-button-item': 'radio-button-group-item',
  switch: 'switch-group',
  'switch-item': 'switch-group-item',
  'hover-card-popover': 'hover-card',
}

/**
 * Convert a recursica_ui-kit.json component key to the slug of its page
 * Examples:
 * - "button" → "button"
 * - "checkbox-item" → "checkbox-group-item"
 */
export function uikitKeyToSlug(key: string): string {
  return UIKIT_KEY_PAGE_SLUGS[key] ?? key
}
