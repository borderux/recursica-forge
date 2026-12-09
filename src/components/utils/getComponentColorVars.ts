/**
 * Shared utility for resolving component color CSS variables
 *
 * This utility extracts the common logic for determining which CSS variables
 * to use for component colors based on variants and layers.
 * This pattern will be reused across all components.
 */

import { getComponentCssVar } from './cssVarNames'
import type { ComponentLayer, ComponentName } from '../registry/types'

export interface ComponentColorVars {
  bgVar: string
  borderVar: string
  labelVar: string
}

export interface GetComponentColorVarsOptions {
  componentName: ComponentName
  colorVariant: string
  layer: ComponentLayer
  mode: 'light' | 'dark'
  src?: string
  imageError?: boolean
}

/**
 * Gets the CSS variable names for component colors based on variant and layer
 */
export function getComponentColorVars({
  componentName,
  colorVariant,
  layer,
  mode,
  src,
  imageError,
}: GetComponentColorVarsOptions): ComponentColorVars {
  // Use recursica_ui-kit.json component colors for standard layers
  // For nested variants: text-solid-background-color-color, text-ghost-background-color-color, icon-solid-background-color-color, icon-ghost-background-color-color, image-background-color
  // recursica_ui-kit.json structure: variants.text.variants.solid.colors.background
  // If variant is just "text" or "icon" (without secondary), default to "solid"
  let variantPath = colorVariant
  if (colorVariant.startsWith('text') || colorVariant.startsWith('icon')) {
    variantPath = colorVariant.includes('-') ? colorVariant : `${colorVariant}-solid`
  } else if (colorVariant.startsWith('image')) {
    variantPath = 'image' // Override secondary styles since images don't have solid/outline/ghost
  }

  const bgVar = getComponentCssVar(
    componentName,
    'colors',
    `${variantPath}-background-color`,
    layer,
  )
  const borderVar = getComponentCssVar(
    componentName,
    'colors',
    `${variantPath}-border-color`,
    layer,
  )

  // Use text-color for text variants, icon-color for icon variants
  let labelVar: string
  if (colorVariant.startsWith('text')) {
    labelVar = getComponentCssVar(componentName, 'colors', `${variantPath}-text-color`, layer)
  } else if (colorVariant.startsWith('icon')) {
    labelVar = getComponentCssVar(componentName, 'colors', `${variantPath}-icon-color`, layer)
  } else {
    // For image variant, there's no label/color property
    labelVar = getComponentCssVar(componentName, 'colors', `${variantPath}-background-color`, layer) // Fallback
  }

  // For images, use the image variant's border-color instead of the current variant's border-color
  let finalBorderVar = borderVar
  if ((src && !imageError) || colorVariant.startsWith('image')) {
    finalBorderVar = getComponentCssVar(componentName, 'colors', 'image-border-color', layer)
  }

  return { bgVar, borderVar: finalBorderVar, labelVar }
}
