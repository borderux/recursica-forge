/**
 * Mantine Chip Implementation
 *
 * Mantine-specific Chip component that uses CSS variables for theming.
 * Note: Mantine doesn't have a native Chip component, so we use Badge as the base.
 */

import React, { useState, useEffect } from 'react'
import { ActionIcon } from '@mantine/core'
import type { ChipProps as AdapterChipProps } from '../dispatch/Chip'
import {
  buildVariantColorCssVar,
  getComponentLevelCssVar,
  getComponentTextCssVar,
  buildComponentCssVarPath,
} from '../../../utils/cssVarNames'
import { getElevationBoxShadow } from '../../../utils/brandCssVars'
import { useThemeMode } from '../../../../modules/theme/ThemeModeContext'
import { readCssVar } from '../../../../core/css/readCssVar'
import { iconNameToReactComponent } from '../../../../modules/components/iconUtils'
import './Chip.css'

export default function Chip({
  children,
  variant = 'unselected',
  size = 'default',
  layer = 'layer-0',
  elevation,
  onClick,
  onDelete,
  deletable = false,
  className,
  style,
  icon,
  mantine,
  ...props
}: AdapterChipProps) {
  const { mode } = useThemeMode()

  // Force re-render when CSS vars change (needed for Mantine to pick up CSS var changes)
  const [, setUpdateKey] = useState(0)

  // State to force re-renders when text CSS variables change
  const [, setTextVarsUpdate] = useState(0)

  useEffect(() => {
    // Get text CSS variables for reactive updates
    const fontFamilyVar = getComponentTextCssVar('Chip', 'text', 'font-family')
    const fontSizeVar = getComponentTextCssVar('Chip', 'text', 'font-size')
    const fontWeightVar = getComponentTextCssVar('Chip', 'text', 'font-weight')
    const letterSpacingVar = getComponentTextCssVar('Chip', 'text', 'letter-spacing')
    const lineHeightVar = getComponentTextCssVar('Chip', 'text', 'line-height')
    const textDecorationVar = getComponentTextCssVar('Chip', 'text', 'text-decoration')
    const textTransformVar = getComponentTextCssVar('Chip', 'text', 'text-transform')
    const fontStyleVar = getComponentTextCssVar('Chip', 'text', 'font-style')

    const textCssVars = [
      fontFamilyVar,
      fontSizeVar,
      fontWeightVar,
      letterSpacingVar,
      lineHeightVar,
      textDecorationVar,
      textTransformVar,
      fontStyleVar,
    ]

    // Get color CSS variables for reactive updates
    const chipColorVarForListener = buildVariantColorCssVar('Chip', variant, 'text-color', layer)
    const chipBgForListener = buildVariantColorCssVar('Chip', variant, 'background-color', layer)
    const chipBorderForListener = buildVariantColorCssVar('Chip', variant, 'border-color', layer)
    const chipIconColorVarForListener = buildVariantColorCssVar(
      'Chip',
      variant,
      'leading-icon-color',
      layer,
    )

    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      const updatedVars = detail?.cssVars || []
      // Re-render if chip CSS vars were updated, or if text CSS vars were updated, or if color vars were updated
      const shouldUpdate =
        updatedVars.length === 0 ||
        updatedVars.some((v: string) => v.includes('chip') || v.includes('components-chip')) ||
        updatedVars.some((cssVar: string) => textCssVars.includes(cssVar)) ||
        updatedVars.includes(chipColorVarForListener) ||
        updatedVars.includes(chipIconColorVarForListener) ||
        updatedVars.includes(chipBgForListener) ||
        updatedVars.includes(chipBorderForListener)

      if (shouldUpdate) {
        setUpdateKey((prev) => prev + 1)
        setTextVarsUpdate((prev) => prev + 1)
      }
    }
    window.addEventListener('cssVarsUpdated', handleUpdate)

    // Also watch for direct style changes using MutationObserver
    const observer = new MutationObserver(() => {
      setUpdateKey((prev) => prev + 1)
      setTextVarsUpdate((prev) => prev + 1)
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    })

    return () => {
      window.removeEventListener('cssVarsUpdated', handleUpdate)
      observer.disconnect()
    }
  }, [variant, layer])

  // Map unified size to Mantine size
  const mantineSize = size === 'small' ? 'xs' : 'md'

  // Colors now live under variants.selection-states.<sel>[.variants.states.error].properties.colors.
  // The legacy `variant` values map: unselected/selected → base of that selection; error/error-selected
  // → the `error` interaction-state of unselected/selected respectively.
  const LEGACY_VARIANTS = ['unselected', 'selected', 'error', 'error-selected']
  const isLegacyVariant = LEGACY_VARIANTS.includes(variant)
  const chipIsError = variant === 'error' || variant === 'error-selected'
  // Legacy names collapse onto the built-in unselected/selected selection-states; any other
  // value is a custom selection-state variant created in the editor, whose colours live at
  // variants.selection-states.<name>.
  const chipSel = isLegacyVariant
    ? variant === 'selected' || variant === 'error-selected'
      ? 'selected'
      : 'unselected'
    : variant
  const chipColor = (prop: string) =>
    chipIsError
      ? buildComponentCssVarPath(
          'Chip',
          'variants',
          'selection-states',
          chipSel,
          'variants',
          'states',
          'error',
          'properties',
          'colors',
          layer,
          prop,
        )
      : buildComponentCssVarPath(
          'Chip',
          'variants',
          'selection-states',
          chipSel,
          'properties',
          'colors',
          layer,
          prop,
        )

  const chipBgVar = chipColor('background-color')
  const chipBorderVar = chipColor('border-color')

  const chipColorVar = chipColor('text-color')
  const chipIconColorVar = chipColorVar

  // Get size CSS variables - Chip size properties are component-level (not layer-specific)
  // NEW STRUCTURE: properties.{property}
  // Properties that exist: border-size, border-radius, horizontal-padding, vertical-padding, icon-text-gap, icon
  const iconSizeVar = getComponentLevelCssVar('Chip', 'icon-size')
  const closeIconSizeVar = getComponentLevelCssVar('Chip', 'close-icon-size')
  const iconGapVar = getComponentLevelCssVar('Chip', 'icon-text-gap')
  // Get icon color CSS variables from variant-level per-layer colors
  const leadingIconColorVar = chipColor('leading-icon-color')
  const selectedIconColorVar = chipColor('selected-icon-color')
  const closeIconColorVar = chipColor('close-icon-color')
  const horizontalPaddingVar = getComponentLevelCssVar('Chip', 'horizontal-padding')
  const verticalPaddingVar = getComponentLevelCssVar('Chip', 'vertical-padding')
  const borderSizeVar = getComponentLevelCssVar('Chip', 'border-size')
  const borderRadiusVar = getComponentLevelCssVar('Chip', 'border-radius')

  // Get text styling CSS variables using getComponentTextCssVar (for text style toolbar)
  const fontFamilyVar = getComponentTextCssVar('Chip', 'text', 'font-family')
  const fontSizeVar = getComponentTextCssVar('Chip', 'text', 'font-size')
  const fontWeightVar = getComponentTextCssVar('Chip', 'text', 'font-weight')
  const letterSpacingVar = getComponentTextCssVar('Chip', 'text', 'letter-spacing')
  const lineHeightVar = getComponentTextCssVar('Chip', 'text', 'line-height')
  const textDecorationVar = getComponentTextCssVar('Chip', 'text', 'text-decoration')
  const textTransformVar = getComponentTextCssVar('Chip', 'text', 'text-transform')
  const fontStyleVar = getComponentTextCssVar('Chip', 'text', 'font-style')

  // CSS variables in stylesheets ARE reactive - they update automatically when the variable on documentElement changes
  // The border-size is set via CSS custom property in styles.root, which will update reactively

  // Use Button's max-width and height vars (same as Button component)
  // Use Chip's own min-width so toolbar can control it
  // NEW STRUCTURE: properties.min-width, properties.max-width
  const sizePrefix = size === 'small' ? 'small' : 'default'
  const minWidthVar =
    getComponentLevelCssVar('Chip', 'min-width') ||
    buildComponentCssVarPath('Button', 'variants', 'sizes', sizePrefix, 'properties', 'min-width')
  const maxWidthVar =
    getComponentLevelCssVar('Chip', 'max-width') ||
    buildComponentCssVarPath('Button', 'properties', 'max-width')
  const heightVar = buildComponentCssVarPath(
    'Button',
    'variants',
    'sizes',
    sizePrefix,
    'properties',
    'height',
  )

  // Handle delete functionality - use ActionIcon in rightSection
  const CloseIcon = iconNameToReactComponent('x')
  const CheckIcon = iconNameToReactComponent('check')
  const isSelected = variant === 'selected' || variant === 'error-selected'
  const showCheckmark = isSelected && !!CheckIcon

  const deleteIcon =
    deletable && onDelete ? (
      <ActionIcon
        size="xs"
        radius="xl"
        variant="transparent"
        onClick={(e: React.MouseEvent) => {
          e.stopPropagation()
          onDelete(e)
        }}
        className="recursica-chip-delete"
        style={{
          color: 'inherit',
          width: `var(${closeIconSizeVar}, 16px)`,
          height: `var(${closeIconSizeVar}, 16px)`,
          minWidth: `var(${closeIconSizeVar}, 16px)`,
          minHeight: `var(${closeIconSizeVar}, 16px)`,
          maxWidth: `var(${closeIconSizeVar}, 16px)`,
          maxHeight: `var(${closeIconSizeVar}, 16px)`,
        }}
      >
        {CloseIcon ? <CloseIcon width="100%" height="100%" /> : '×'}
      </ActionIcon>
    ) : undefined

  // Build leftSection content - render checkmark for selected variants, with leading icon if provided
  const leftSectionContent =
    showCheckmark || icon ? (
      <span
        className="recursica-chip-left-section"
        style={{
          width: `var(${iconSizeVar}, 16px)`,
          height: `var(${iconSizeVar}, 16px)`,
          minWidth: `var(${iconSizeVar}, 16px)`,
          minHeight: `var(${iconSizeVar}, 16px)`,
          maxWidth: `var(${iconSizeVar}, 16px)`,
          maxHeight: `var(${iconSizeVar}, 16px)`,
          flexShrink: 0,
          flexGrow: 0,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'visible',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Leading icon with disabled opacity if checkmark is present */}
        {icon && (
          <span
            style={{
              position: showCheckmark ? 'absolute' : 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: showCheckmark ? `var(--recursica_brand_${mode}-state-disabled, 0.5)` : 1,
            }}
          >
            {icon}
          </span>
        )}
        {/* Checkmark icon - uses leading icon size (iconSizeVar) via container sizing
          The container above uses iconSizeVar, and this checkmark fills 100% of that container */}
        {showCheckmark && CheckIcon && (
          <span
            style={{
              position: icon ? 'absolute' : 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: icon ? 1 : undefined,
              color: selectedIconColorVar ? `var(${selectedIconColorVar})` : undefined,
            }}
          >
            {/* Checkmark uses leading icon size via container - iconSizeVar is the leading icon size CSS variable */}
            <CheckIcon width="100%" height="100%" />
          </span>
        )}
      </span>
    ) : undefined

  // Merge library-specific props
  const Component = onClick ? 'button' : 'div'
  const isButton = Component === 'button'

  const rootStyles = {
    // Set CSS custom properties in styles.root to ensure they're applied to the root element
    '--chip-border-size': `var(${borderSizeVar})`,
    '--chip-icon-text-gap':
      (icon || showCheckmark || (deletable && onDelete)) && children ? `var(${iconGapVar})` : '0px',
    borderStyle: 'solid',
    borderColor: chipBorderVar ? `var(${chipBorderVar})` : undefined,

    // Set CSS custom properties for CSS file
    '--chip-bg': `var(${chipBgVar})`,
    '--chip-color': chipColorVar ? `var(${chipColorVar})` : undefined,
    '--chip-icon-color': chipIconColorVar ? `var(${chipIconColorVar})` : undefined,
    '--chip-icon-size': icon || showCheckmark ? `var(${iconSizeVar})` : undefined,
    '--chip-border': `var(${chipBorderVar})`,
    '--chip-close-icon-size': deletable && onDelete ? `var(${closeIconSizeVar}, 16px)` : '0px',
    '--chip-leading-icon-color': leadingIconColorVar
      ? `var(${leadingIconColorVar})`
      : chipIconColorVar
        ? `var(${chipIconColorVar})`
        : undefined,
    '--chip-selected-icon-color': selectedIconColorVar
      ? `var(${selectedIconColorVar})`
      : chipIconColorVar
        ? `var(${chipIconColorVar})`
        : undefined,
    '--chip-close-icon-color': closeIconColorVar
      ? `var(${closeIconColorVar})`
      : chipIconColorVar
        ? `var(${chipIconColorVar})`
        : undefined,
    '--chip-padding-x': `var(${horizontalPaddingVar})`,
    '--chip-padding-y': `var(${verticalPaddingVar})`,
    '--chip-border-radius': `var(${borderRadiusVar})`,

    '--chip-font-family': fontFamilyVar ? `var(${fontFamilyVar})` : undefined,
    '--chip-font-size': fontSizeVar ? `var(${fontSizeVar})` : undefined,
    '--chip-font-weight': fontWeightVar ? `var(${fontWeightVar})` : undefined,
    '--chip-letter-spacing': letterSpacingVar ? `var(${letterSpacingVar})` : undefined,
    '--chip-line-height': lineHeightVar ? `var(${lineHeightVar})` : undefined,
    '--chip-text-decoration': textDecorationVar ? `var(${textDecorationVar})` : undefined,
    '--chip-text-transform': textTransformVar ? `var(${textTransformVar})` : undefined,
    '--chip-font-style': fontStyleVar ? `var(${fontStyleVar})` : undefined,

    fontFamily: fontFamilyVar ? `var(${fontFamilyVar})` : undefined,
    fontSize: fontSizeVar ? `var(${fontSizeVar})` : undefined,
    fontWeight: fontWeightVar ? `var(${fontWeightVar})` : undefined,
    letterSpacing: letterSpacingVar ? `var(${letterSpacingVar})` : undefined,
    lineHeight: lineHeightVar ? `var(${lineHeightVar})` : undefined,
    textDecoration: textDecorationVar ? `var(${textDecorationVar})` : 'none',
    textTransform: textTransformVar ? `var(${textTransformVar})` : 'none',
    fontStyle: fontStyleVar ? `var(${fontStyleVar})` : 'normal',

    backgroundColor: `var(${chipBgVar})`,
    color: chipColorVar ? `var(${chipColorVar})` : undefined,
    paddingLeft: `var(${horizontalPaddingVar})`,
    paddingRight: `var(${horizontalPaddingVar})`,
    paddingTop: `var(${verticalPaddingVar})`,
    paddingBottom: `var(${verticalPaddingVar})`,
    borderWidth: `var(${borderSizeVar})`,
    borderRadius: `var(${borderRadiusVar})`,

    minWidth: `var(${minWidthVar})`,
    '--chip-min-width': `var(${minWidthVar})`,
    '--chip-max-width': `var(${maxWidthVar})`,

    ...(() => {
      const elevationBoxShadow = getElevationBoxShadow(mode, elevation)
      return elevationBoxShadow ? { boxShadow: elevationBoxShadow } : {}
    })(),

    ...mantine?.styles?.root,
    ...style,
  }

  const leftSectionStyles = {
    width: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    height: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    minWidth: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    minHeight: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    maxWidth: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    maxHeight: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    flexBasis: icon ? `var(${iconSizeVar}, 16px)` : undefined,
    flexShrink: 0,
    flexGrow: 0,
    overflow: 'hidden',
    display: icon ? 'inline-flex' : undefined,
    alignItems: 'center',
    justifyContent: 'center',
    ...((variant === 'error' || variant === 'error-selected') && icon
      ? {
          color: leadingIconColorVar ? `var(${leadingIconColorVar})` : `var(${chipIconColorVar})`,
        }
      : {}),
    ...mantine?.styles?.leftSection,
  }

  return (
    <Component
      /* Keep the element stable across selection changes so toggling doesn't
         remount it and drop keyboard focus (variant intentionally excluded). */
      key={`chip-${layer}`}
      type={isButton ? 'button' : undefined}
      onClick={onClick}
      className={`recursica-chip-root ${mantine?.classNames?.root || ''} ${className || ''}`.trim()}
      style={rootStyles as React.CSSProperties}
      {...props}
    >
      {leftSectionContent && (
        <span
          className={`recursica-chip-left-section ${mantine?.classNames?.leftSection || ''}`.trim()}
          style={leftSectionStyles as React.CSSProperties}
        >
          {leftSectionContent}
        </span>
      )}
      <span
        className={`recursica-chip-label ${mantine?.classNames?.label || ''}`.trim()}
        style={{ padding: '0.15em 0', ...mantine?.styles?.label }}
      >
        {children}
      </span>
      {deleteIcon && (
        <span
          className={`recursica-chip-right-section ${mantine?.classNames?.rightSection || ''}`.trim()}
          style={mantine?.styles?.rightSection}
        >
          {deleteIcon}
        </span>
      )}
    </Component>
  )
}
