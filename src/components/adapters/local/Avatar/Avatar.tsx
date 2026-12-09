/**
 * Mantine Avatar Implementation
 *
 * Mantine-specific Avatar component that uses CSS variables for theming.
 */

import { Avatar as MantineAvatar } from '@mantine/core'
import type { AvatarProps as AdapterAvatarProps } from '../dispatch/Avatar'
import {
  getComponentLevelCssVar,
  getComponentTextCssVar,
  buildComponentCssVarPath,
} from '../../../utils/cssVarNames'
import { getElevationBoxShadow } from '../../../utils/brandCssVars'
import { useThemeMode } from '../../../../modules/theme/ThemeModeContext'
import { useCssVar } from '../../../hooks/useCssVar'
import { readCssVarResolved } from '../../../../core/css/readCssVar'
import { useState, useEffect } from 'react'
import './Avatar.css'

export default function Avatar({
  src,
  alt,
  fallback,
  colorVariant = 'text-ghost',
  sizeVariant = 'default',
  layer = 'layer-0',
  elevation,
  shape = 'circle',
  className,
  style,
  mantine,
  ...props
}: AdapterAvatarProps) {
  const { mode } = useThemeMode()

  // Derive style type and secondary type from colorVariant (e.g., 'text-ghost' → style='text', type='ghost')
  const paddingStyleType = colorVariant.split('-')[0]
  const styleType = colorVariant.split('-').slice(1).join('-') || 'solid'

  // Build color CSS variable paths directly matching the JSON hierarchy:
  // avatar.variants.styles.{style}.variants.types.{type}.properties.colors.{layer}.{property}
  const bgVar =
    paddingStyleType === 'image'
      ? buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          'image',
          'properties',
          'colors',
          layer,
          'background-color',
        )
      : buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          paddingStyleType,
          'variants',
          'types',
          styleType,
          'properties',
          'colors',
          layer,
          'background-color',
        )
  const borderVar =
    paddingStyleType === 'image'
      ? buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          'image',
          'properties',
          'colors',
          layer,
          'border-color',
        )
      : buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          paddingStyleType,
          'variants',
          'types',
          styleType,
          'properties',
          'colors',
          layer,
          'border-color',
        )
  const labelVar =
    paddingStyleType === 'text'
      ? buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          'text',
          'variants',
          'types',
          styleType,
          'properties',
          'colors',
          layer,
          'text-color',
        )
      : paddingStyleType === 'icon'
        ? buildComponentCssVarPath(
            'Avatar',
            'variants',
            'styles',
            'icon',
            'variants',
            'types',
            styleType,
            'properties',
            'colors',
            layer,
            'icon-color',
          )
        : bgVar

  // Reactively read border color to trigger re-renders when it changes
  const borderColorValue = useCssVar(borderVar, '')
  // Image style variant uses a flat path (no secondary solid/outline/ghost nesting)
  // For text/icon styles, border-size is under styles.{type}.variants.types.{secondary}.properties.border-size
  const borderSizeStyleVar =
    paddingStyleType === 'image'
      ? buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          'image',
          'properties',
          'border-size',
        )
      : buildComponentCssVarPath(
          'Avatar',
          'variants',
          'styles',
          paddingStyleType,
          'variants',
          'types',
          styleType,
          'properties',
          'border-size',
        )

  const borderRadiusVar = buildComponentCssVarPath(
    'Avatar',
    'variants',
    'styles',
    paddingStyleType,
    'properties',
    'border-radius',
  )
  const paddingVar = buildComponentCssVarPath(
    'Avatar',
    'variants',
    'styles',
    paddingStyleType,
    'properties',
    'padding',
  )
  const iconWidthVar = buildComponentCssVarPath(
    'Avatar',
    'variants',
    'sizes',
    sizeVariant,
    'properties',
    'width',
  )
  const iconHeightVar = buildComponentCssVarPath(
    'Avatar',
    'variants',
    'sizes',
    sizeVariant,
    'properties',
    'height',
  )
  const iconSizeVar = buildComponentCssVarPath(
    'Avatar',
    'variants',
    'sizes',
    sizeVariant,
    'properties',
    'icon-size',
  )

  // Reactively read border-radius to trigger re-renders when it changes
  const borderRadiusValueRaw = useCssVar(borderRadiusVar, '')
  // Resolve the border-radius value (handles var() references)
  const [borderRadiusValue, setBorderRadiusValue] = useState(() => {
    const resolved = readCssVarResolved(borderRadiusVar, 10)
    return resolved || borderRadiusValueRaw || `var(${borderRadiusVar})`
  })

  useEffect(() => {
    const updateBorderRadius = () => {
      const resolved = readCssVarResolved(borderRadiusVar, 10)
      if (resolved) {
        setBorderRadiusValue(resolved)
        return
      }
      setBorderRadiusValue(borderRadiusValueRaw || `var(${borderRadiusVar})`)
    }

    updateBorderRadius()

    // Listen for CSS variable updates
    const handleCssVarUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (!detail?.cssVars || detail.cssVars.includes(borderRadiusVar)) {
        updateBorderRadius()
      }
    }

    window.addEventListener('cssVarsUpdated', handleCssVarUpdate)

    // Also watch for direct style changes
    const observer = new MutationObserver(() => {
      updateBorderRadius()
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    })

    return () => {
      window.removeEventListener('cssVarsUpdated', handleCssVarUpdate)
      observer.disconnect()
    }
  }, [borderRadiusVar, borderRadiusValueRaw])

  // Get text CSS variables - use size variant for variant-specific text properties
  const fontFamilyVar = getComponentTextCssVar('Avatar', 'text', 'font-family', sizeVariant)
  const fontSizeVar = getComponentTextCssVar('Avatar', 'text', 'font-size', sizeVariant)
  const fontWeightVar = getComponentTextCssVar('Avatar', 'text', 'font-weight', sizeVariant)
  const letterSpacingVar = getComponentTextCssVar('Avatar', 'text', 'letter-spacing', sizeVariant)
  const lineHeightVar = getComponentTextCssVar('Avatar', 'text', 'line-height', sizeVariant)
  const textDecorationVar = getComponentTextCssVar('Avatar', 'text', 'text-decoration', sizeVariant)
  const textTransformVar = getComponentTextCssVar('Avatar', 'text', 'text-transform', sizeVariant)
  const fontStyleVar = getComponentTextCssVar('Avatar', 'text', 'font-style', sizeVariant)

  // Map unified size to Mantine size
  const mantineSize = sizeVariant === 'small' ? 'xs' : sizeVariant === 'default' ? 'md' : 'lg'

  // Handle elevation
  const elevationBoxShadow = getElevationBoxShadow(mode, elevation)

  // Calculate border radius value for Mantine's radius prop and inline style
  const borderRadiusForMantine =
    shape === 'circle' ? '50%' : borderRadiusValue || `var(${borderRadiusVar})`

  return (
    <MantineAvatar
      src={
        src ||
        (paddingStyleType === 'image'
          ? 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
          : undefined)
      }
      alt={alt}
      size={mantineSize}
      className={className}
      data-avatar-type={paddingStyleType}
      // Don't set radius prop - let our CSS and inline styles handle it
      style={
        {
          // Set CSS custom properties that reference the UIKit CSS vars directly
          '--avatar-bg': `var(${bgVar})`,
          backgroundColor: paddingStyleType === 'image' ? `var(${bgVar})` : undefined,
          '--avatar-border': borderColorValue || `var(${borderVar})`,
          '--avatar-label':
            paddingStyleType === 'image'
              ? borderColorValue || `var(${borderVar})`
              : `var(${labelVar})`,
          '--avatar-size': `var(${iconWidthVar})`,
          '--avatar-width': `var(${iconWidthVar})`,
          '--avatar-height': `var(${iconHeightVar})`,
          '--avatar-icon-size': `var(${iconSizeVar})`,
          '--avatar-border-size': `var(${borderSizeStyleVar})`,
          // Set the CSS variable - for circle, use 50%, otherwise use the resolved value
          '--avatar-border-radius': borderRadiusForMantine,
          // Also set borderRadius directly to ensure it applies (Mantine might override CSS custom properties)
          borderRadius: borderRadiusForMantine,
          '--avatar-padding': `var(${paddingVar})`,
          '--avatar-icon-width': `var(${iconWidthVar})`,
          '--avatar-icon-height': `var(${iconHeightVar})`,
          '--avatar-font-family': `var(${fontFamilyVar})`,
          '--avatar-font-size': `var(${fontSizeVar})`,
          '--avatar-font-weight': `var(${fontWeightVar})`,
          '--avatar-letter-spacing': `var(${letterSpacingVar})`,
          '--avatar-line-height': `var(${lineHeightVar})`,
          '--avatar-text-decoration': `var(${textDecorationVar})`,
          '--avatar-text-transform': `var(${textTransformVar})`,
          '--avatar-font-style': `var(${fontStyleVar})`,
          // Only set non-CSS-variable styles here (like boxShadow for elevation)
          ...(elevationBoxShadow ? { boxShadow: elevationBoxShadow } : {}),
          ...style,
        } as React.CSSProperties
      }
      {...mantine}
      {...props}
    >
      {fallback}
    </MantineAvatar>
  )
}
