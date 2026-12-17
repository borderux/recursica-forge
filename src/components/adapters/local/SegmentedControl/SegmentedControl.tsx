/**
 * Mantine SegmentedControl Implementation
 *
 * Mantine-specific SegmentedControl component that uses CSS variables for theming.
 */

import { SegmentedControl as MantineSegmentedControl } from '@mantine/core'
import type { SegmentedControlProps as AdapterSegmentedControlProps } from '../dispatch/SegmentedControl'
import { getComponentLevelCssVar, buildComponentCssVarPath } from '../../../utils/cssVarNames'
import { useEffect, useRef } from 'react'
import { getElevationBoxShadow, parseElevationValue } from '../../../utils/brandCssVars'
import { useThemeMode } from '../../../../modules/theme/ThemeModeContext'
import { readCssVar } from '../../../../core/css/readCssVar'
import { useCssVar, useCssVarsRevision } from '../../../hooks/useCssVar'
import './SegmentedControl.css'
import { passThroughStyles } from '../mantinePassThrough'
import type { CssVarStyle } from '../../../utils/cssVarStyle'

export default function SegmentedControl({
  items,
  value,
  defaultValue,
  onChange,
  orientation = 'horizontal',
  fullWidth = false,
  layer = 'layer-0',
  elevation,
  disabled = false,
  showLabel = true,
  componentNameForCssVars: _componentNameForCssVars,
  selectionState,
  className,
  style,
  mantine,
  ...props
}: AdapterSegmentedControlProps) {
  const { mode } = useThemeMode()
  useCssVarsRevision()

  // Map unified orientation to Mantine orientation
  const mantineOrientation = orientation === 'vertical' ? 'vertical' : 'horizontal'
  const mantineSize = 'md' // Default size
  const isVertical = orientation === 'vertical'

  // Get CSS variables - container properties (always from SegmentedControl)
  const containerBgVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'colors',
    layer,
    'background-color',
  )
  const containerBorderColorVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'colors',
    layer,
    'border-color',
  )
  const containerBorderSizeVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'border-size',
  )
  const containerBorderRadiusVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'border-radius',
  )
  const containerElevationVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'elevation',
  )
  const containerPaddingHorizontalVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'padding-horizontal',
  )
  const containerPaddingVerticalVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'padding-vertical',
  )

  // Get CSS variables - padding (applied to all items) - always use SegmentedControlItem for item properties
  const paddingHorizontalVar = buildComponentCssVarPath(
    'SegmentedControlItem',
    'properties',
    'item',
    'padding-horizontal',
  )
  const heightVar = buildComponentCssVarPath('SegmentedControlItem', 'properties', 'item', 'height')

  // Selected/unselected are now selection-state variants on SegmentedControlItem:
  // variants/selection-states/<selected|unselected>/properties/{colors,border-size,border-radius,elevation,text}.
  const sciColor = (state: string, prop: string) =>
    buildComponentCssVarPath(
      'SegmentedControlItem',
      'variants',
      'selection-states',
      state,
      'properties',
      'colors',
      layer,
      prop,
    )
  const sciProp = (state: string, prop: string) =>
    buildComponentCssVarPath(
      'SegmentedControlItem',
      'variants',
      'selection-states',
      state,
      'properties',
      prop,
    )

  // The selected segment reads from the 'selected' state by default, but a custom selection-state
  // (any name other than the built-in selected/unselected) overrides it so its edits are reflected.
  const selectedStateName =
    selectionState && selectionState !== 'selected' && selectionState !== 'unselected'
      ? selectionState
      : 'selected'

  // Get CSS variables - selected properties
  const selectedBgVar = sciColor(selectedStateName, 'background-color')
  const selectedBorderColorVar = sciColor(selectedStateName, 'border-color')
  const selectedBorderSizeVar = sciProp(selectedStateName, 'border-size')
  const selectedBorderRadiusVar = sciProp(selectedStateName, 'border-radius')
  const selectedElevationVar = sciProp(selectedStateName, 'elevation')

  // Get CSS variables - unselected properties
  const unselectedBgVar = sciColor('unselected', 'background-color')
  const unselectedBorderColorVar = sciColor('unselected', 'border-color')
  const unselectedBorderSizeVar = sciProp('unselected', 'border-size')
  const unselectedBorderRadiusVar = sciProp('unselected', 'border-radius')
  const unselectedElevationVar = sciProp('unselected', 'elevation')
  const unselectedTextColorVar = sciColor('unselected', 'text-color')

  // Get CSS variables - item properties (applied to all items; shared dims, not per-state)
  const itemBorderRadiusVar = buildComponentCssVarPath(
    'SegmentedControlItem',
    'properties',
    'item',
    'border-radius',
  )

  // Selected text color
  const selectedTextVar = sciColor(selectedStateName, 'text-color')

  // Get other properties - always use SegmentedControlItem for item properties, SegmentedControl for container properties
  const itemGapVar = getComponentLevelCssVar('SegmentedControl', 'item-gap')
  const iconSizeVar = buildComponentCssVarPath(
    'SegmentedControlItem',
    'properties',
    'item',
    'icon-size',
  )
  const iconGapVar = buildComponentCssVarPath(
    'SegmentedControlItem',
    'properties',
    'item',
    'icon-text-gap',
  )

  // Read padding and icon gap values
  const paddingHorizontalValue = readCssVar(paddingHorizontalVar)
  const heightValue = readCssVar(heightVar)
  const containerPaddingHorizontalValue = readCssVar(containerPaddingHorizontalVar)
  const containerPaddingVerticalValue = readCssVar(containerPaddingVerticalVar)
  const iconGapValueForStyles = iconGapVar ? readCssVar(iconGapVar) : null

  // Get divider properties
  const dividerColorVar = buildComponentCssVarPath(
    'SegmentedControl',
    'properties',
    'colors',
    layer,
    'divider-color',
  )
  const dividerSizeVar = getComponentLevelCssVar('SegmentedControl', 'divider-size')

  // Text style now lives under each selection-state variant: variants/selection-states/<state>/properties/text/*
  const sciText = (state: string, prop: string) =>
    buildComponentCssVarPath(
      'SegmentedControlItem',
      'variants',
      'selection-states',
      state,
      'properties',
      'text',
      prop,
    )

  // Get selected text properties
  const selectedFontFamilyVar = sciText(selectedStateName, 'font-family')
  const selectedFontSizeVar = sciText(selectedStateName, 'font-size')
  const selectedFontWeightVar = sciText(selectedStateName, 'font-weight')
  const selectedLetterSpacingVar = sciText(selectedStateName, 'letter-spacing')
  const selectedLineHeightVar = sciText(selectedStateName, 'line-height')
  const selectedTextDecorationVar = sciText(selectedStateName, 'text-decoration')
  const selectedTextTransformVar = sciText(selectedStateName, 'text-transform')
  const selectedFontStyleVar = sciText(selectedStateName, 'font-style')

  // Get unselected text properties
  const unselectedFontFamilyVar = sciText('unselected', 'font-family')
  const unselectedFontSizeVar = sciText('unselected', 'font-size')
  const unselectedFontWeightVar = sciText('unselected', 'font-weight')
  const unselectedLetterSpacingVar = sciText('unselected', 'letter-spacing')
  const unselectedLineHeightVar = sciText('unselected', 'line-height')
  const unselectedTextDecorationVar = sciText('unselected', 'text-decoration')
  const unselectedTextTransformVar = sciText('unselected', 'text-transform')
  const unselectedFontStyleVar = sciText('unselected', 'font-style')

  // Reactively read border-size and divider-size
  const borderSizeValue = useCssVar(containerBorderSizeVar, '1px')
  const selectedBorderSizeValue = useCssVar(selectedBorderSizeVar, '1px')
  const unselectedBorderSizeValue = useCssVar(unselectedBorderSizeVar, '0px')
  const dividerSizeValue = useCssVar(dividerSizeVar, '1px')

  // Convert items to Mantine format with icons and labels
  const mantineData = items.map((item) => {
    const hasIcon = !!item.icon
    const hasLabel = !!item.label && showLabel
    let label: React.ReactNode = null

    // If item has both icon and label, combine them
    if (hasIcon && hasLabel) {
      label = (
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap:
              iconGapVar && iconGapValueForStyles
                ? `var(${iconGapVar})`
                : iconGapVar && !iconGapValueForStyles
                  ? '0px'
                  : '8px',
          }}
        >
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: iconSizeVar ? `var(${iconSizeVar})` : '16px',
              height: iconSizeVar ? `var(${iconSizeVar})` : '16px',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
              }}
            >
              {item.icon}
            </span>
          </span>
          <span>{item.label}</span>
        </span>
      )
    } else if (hasIcon && !hasLabel) {
      // Icon only
      label = (
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: iconSizeVar ? `var(${iconSizeVar})` : '16px',
            height: iconSizeVar ? `var(${iconSizeVar})` : '16px',
          }}
        >
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
            }}
          >
            {item.icon}
          </span>
        </span>
      )
    } else if (hasLabel && !hasIcon) {
      // Label only
      label = item.label
    }

    return {
      value: item.value,
      label,
      disabled: item.disabled || disabled,
    }
  })

  // Elevations are read in JS (to build box-shadows), so they are re-read on every CSS var change
  const readElevation = (cssVar: string) => {
    const value = readCssVar(cssVar)
    return value ? parseElevationValue(value) : undefined
  }
  const containerElevationFromVar = readElevation(containerElevationVar)
  const selectedElevationFromVar = readElevation(selectedElevationVar)
  const unselectedElevationFromVar = readElevation(unselectedElevationVar)

  const componentElevation = elevation ?? containerElevationFromVar ?? undefined
  const elevationBoxShadow =
    componentElevation && componentElevation !== 'elevation-0'
      ? getElevationBoxShadow(mode, componentElevation)
      : undefined
  const selectedElevationBoxShadow =
    selectedElevationFromVar && selectedElevationFromVar !== 'elevation-0'
      ? getElevationBoxShadow(mode, selectedElevationFromVar)
      : undefined
  const unselectedElevationBoxShadow =
    unselectedElevationFromVar && unselectedElevationFromVar !== 'elevation-0'
      ? getElevationBoxShadow(mode, unselectedElevationFromVar)
      : undefined

  const wrapperRef = useRef<HTMLDivElement>(null)

  // Inject divider elements between controls and fix margins
  useEffect(() => {
    if (!wrapperRef.current) return

    const root = wrapperRef.current.querySelector('.mantine-SegmentedControl-root')
    if (!root) return

    const applyMarginFixes = () => {
      const controls = root.querySelectorAll('.mantine-SegmentedControl-control')

      controls.forEach((control, index) => {
        const isLast = index === controls.length - 1
        const isFirst = index === 0

        // Explicitly set margins via inline styles with !important to override CSS
        if (isFirst) {
          if (isVertical) {
            ;(control as HTMLElement).style.setProperty('margin-top', '0', 'important')
          } else {
            ;(control as HTMLElement).style.setProperty('margin-left', '0', 'important')
          }
        }
        if (isLast) {
          if (isVertical) {
            ;(control as HTMLElement).style.setProperty('margin-bottom', '0', 'important')
          } else {
            ;(control as HTMLElement).style.setProperty('margin-right', '0', 'important')
          }
        }
      })
    }

    // Remove existing dividers
    const existingDividers = root.querySelectorAll('.recursica-segmented-control-divider')
    existingDividers.forEach((divider) => divider.remove())

    const controls = root.querySelectorAll('.mantine-SegmentedControl-control')

    // Apply margin fixes immediately
    applyMarginFixes()

    controls.forEach((control, index) => {
      const isSelected = control.hasAttribute('data-active')
      const isLast = index === controls.length - 1
      const nextControl = controls[index + 1]
      const isNextSelected = nextControl?.hasAttribute('data-active')
      const shouldAddDivider = !isLast && !isSelected && !isNextSelected

      if (shouldAddDivider) {
        const divider = document.createElement('div')
        divider.className = 'recursica-segmented-control-divider'
        divider.setAttribute('data-orientation', isVertical ? 'vertical' : 'horizontal')

        // Append divider as a child of the control so it's positioned relative to it
        control.appendChild(divider)
      }
    })

    // Watch for changes and re-apply margin fixes
    const observer = new MutationObserver(() => {
      applyMarginFixes()
    })
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    })

    return () => {
      observer.disconnect()
    }
  }, [
    items,
    value,
    defaultValue,
    orientation,
    isVertical,
    itemGapVar,
    dividerSizeVar,
    dividerColorVar,
    containerBorderColorVar,
    unselectedTextColorVar,
  ])

  // Add tooltips to segments when labels are hidden using Mantine Tooltip
  useEffect(() => {
    if (showLabel || !wrapperRef.current) return

    const controls = wrapperRef.current.querySelectorAll('.mantine-SegmentedControl-control')
    const tooltipInstances: Array<{ control: Element; tooltip: HTMLElement; cleanup: () => void }> =
      []

    controls.forEach((control, index) => {
      const item = items[index]
      if (!item) return

      const tooltipText = item.tooltip || (typeof item.label === 'string' ? item.label : '')
      if (!tooltipText) return

      // Create tooltip element using Tooltip component's CSS variables for consistent styling
      const tooltipEl = document.createElement('div')
      tooltipEl.className = 'mantine-segmented-control-tooltip'
      tooltipEl.textContent = tooltipText

      // Get tooltip CSS variables using the proper utility function
      const tooltipBg = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'colors',
        'layer-0',
        'background-color',
      )
      const tooltipTextColor = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'colors',
        'layer-0',
        'text-color',
      )
      const tooltipBorderColor = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'colors',
        'layer-0',
        'border-color',
      )
      const tooltipBorderSize = buildComponentCssVarPath('Tooltip', 'properties', 'border-size')
      const tooltipBorderRadius = buildComponentCssVarPath('Tooltip', 'properties', 'border-radius')
      const tooltipVerticalPadding = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'vertical-padding',
      )
      const tooltipHorizontalPadding = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'horizontal-padding',
      )
      const tooltipMinWidth = buildComponentCssVarPath('Tooltip', 'properties', 'min-width')
      const tooltipMaxWidth = buildComponentCssVarPath('Tooltip', 'properties', 'max-width')
      const tooltipMinHeight = buildComponentCssVarPath('Tooltip', 'properties', 'min-height')
      const tooltipFontFamily = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'text',
        'font-family',
      )
      const tooltipFontSize = buildComponentCssVarPath('Tooltip', 'properties', 'text', 'font-size')
      const tooltipFontWeight = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'text',
        'font-weight',
      )
      const tooltipLetterSpacing = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'text',
        'letter-spacing',
      )
      const tooltipLineHeight = buildComponentCssVarPath(
        'Tooltip',
        'properties',
        'text',
        'line-height',
      )

      // Use the same CSS variables as the Tooltip component for consistent styling
      tooltipEl.style.cssText = `
        position: fixed;
        background-color: var(${tooltipBg}, #000);
        color: var(${tooltipTextColor}, #fff);
        border: var(${tooltipBorderSize}, 1px) solid var(${tooltipBorderColor}, transparent);
        border-radius: var(${tooltipBorderRadius}, 4px);
        padding: var(${tooltipVerticalPadding}, 4px) var(${tooltipHorizontalPadding}, 8px);
        min-width: var(${tooltipMinWidth}, auto);
        max-width: var(${tooltipMaxWidth}, 300px);
        min-height: var(${tooltipMinHeight}, auto);
        font-family: var(${tooltipFontFamily}, inherit);
        font-size: var(${tooltipFontSize}, 12px);
        font-weight: var(${tooltipFontWeight}, 400);
        letter-spacing: var(${tooltipLetterSpacing}, normal);
        line-height: var(${tooltipLineHeight}, 1.5);
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s;
        z-index: 9999;
        white-space: nowrap;
      `
      document.body.appendChild(tooltipEl)

      let timeoutId: NodeJS.Timeout | null = null

      const showTooltip = () => {
        if (timeoutId) clearTimeout(timeoutId)
        timeoutId = setTimeout(() => {
          const rect = control.getBoundingClientRect()
          tooltipEl.style.left = `${rect.left + rect.width / 2}px`
          tooltipEl.style.top = `${rect.top - 8}px`
          tooltipEl.style.transform = 'translate(-50%, -100%)'
          tooltipEl.style.opacity = '1'
        }, 300)
      }

      const hideTooltip = () => {
        if (timeoutId) clearTimeout(timeoutId)
        tooltipEl.style.opacity = '0'
      }

      control.addEventListener('mouseenter', showTooltip as EventListener)
      control.addEventListener('mouseleave', hideTooltip as EventListener)

      tooltipInstances.push({
        control,
        tooltip: tooltipEl,
        cleanup: () => {
          control.removeEventListener('mouseenter', showTooltip as EventListener)
          control.removeEventListener('mouseleave', hideTooltip as EventListener)
          if (timeoutId) clearTimeout(timeoutId)
          document.body.removeChild(tooltipEl)
        },
      })
    })

    return () => {
      tooltipInstances.forEach(({ cleanup }) => cleanup())
    }
  }, [items, showLabel, value, defaultValue, mode])

  const mantineProps = {
    data: mantineData,
    value: value ?? defaultValue,
    onChange: onChange ? (val: string) => onChange(val) : undefined,
    size: mantineSize,
    orientation: mantineOrientation as 'horizontal' | 'vertical',
    disabled,
    // Don't pass fullWidth to Mantine - we control it entirely via our CSS and inline styles
    // Mantine's fullWidth prop might conflict with our custom flex behavior
    className:
      `${className || ''} ${fullWidth ? 'recursica-full-width' : 'recursica-auto-width'}`.trim(),
    styles: {
      root: {
        '--segmented-control-bg': `var(${containerBgVar})`,
        '--segmented-control-text': `var(${unselectedTextColorVar})`,
        '--segmented-control-selected-bg': `var(${selectedBgVar})`,
        '--segmented-control-selected-text': `var(${selectedTextVar})`,
        '--segmented-control-unselected-bg': `var(${unselectedBgVar})`,
        '--segmented-control-unselected-text': `var(${unselectedTextColorVar})`,
        '--segmented-control-border-color': `var(${containerBorderColorVar || unselectedTextColorVar})`,
        '--segmented-control-selected-border-color': `var(${selectedBorderColorVar || selectedBgVar || containerBgVar})`,
        '--segmented-control-unselected-border-color': `var(${unselectedBorderColorVar})`,
        '--segmented-control-border-radius': `var(${containerBorderRadiusVar})`,
        '--segmented-control-border-size': borderSizeValue,
        '--segmented-control-selected-border-size': selectedBorderSizeValue,
        '--segmented-control-unselected-border-size': unselectedBorderSizeValue,
        '--segmented-control-item-border-radius': `var(${itemBorderRadiusVar})`,
        '--segmented-control-selected-border-radius': `var(${selectedBorderRadiusVar}, var(${itemBorderRadiusVar}))`,
        '--segmented-control-unselected-border-radius': `var(${unselectedBorderRadiusVar}, var(${itemBorderRadiusVar}))`,
        '--segmented-control-selected-elevation': selectedElevationFromVar || 'elevation-0',
        '--segmented-control-selected-elevation-shadow': selectedElevationBoxShadow || 'none',
        '--segmented-control-unselected-elevation': unselectedElevationFromVar || 'elevation-0',
        '--segmented-control-unselected-elevation-shadow': unselectedElevationBoxShadow || 'none',
        '--segmented-control-padding-horizontal': paddingHorizontalValue
          ? `var(${paddingHorizontalVar})`
          : '0px',
        '--segmented-control-height': heightValue ? `var(${heightVar})` : 'auto',
        '--segmented-control-container-padding-horizontal': containerPaddingHorizontalValue
          ? `var(${containerPaddingHorizontalVar})`
          : '0px',
        '--segmented-control-container-padding-vertical': containerPaddingVerticalValue
          ? `var(${containerPaddingVerticalVar})`
          : '0px',
        paddingTop: containerPaddingVerticalValue
          ? `var(${containerPaddingVerticalVar})`
          : undefined,
        paddingBottom: containerPaddingVerticalValue
          ? `var(${containerPaddingVerticalVar})`
          : undefined,
        paddingLeft: containerPaddingHorizontalValue
          ? `var(${containerPaddingHorizontalVar})`
          : undefined,
        paddingRight: containerPaddingHorizontalValue
          ? `var(${containerPaddingHorizontalVar})`
          : undefined,
        '--segmented-control-item-gap': `var(${itemGapVar})`,
        '--segmented-control-icon-text-gap':
          iconGapVar && iconGapValueForStyles ? `var(${iconGapVar})` : '0px',
        '--segmented-control-divider-color': `var(${dividerColorVar || containerBorderColorVar || unselectedTextColorVar})`,
        '--segmented-control-divider-size': dividerSizeValue,
        '--segmented-control-selected-font-family': `var(${selectedFontFamilyVar})`,
        '--segmented-control-selected-font-size': `var(${selectedFontSizeVar})`,
        '--segmented-control-selected-font-weight': `var(${selectedFontWeightVar})`,
        '--segmented-control-selected-letter-spacing': selectedLetterSpacingVar
          ? `var(${selectedLetterSpacingVar})`
          : 'normal',
        '--segmented-control-selected-line-height': `var(${selectedLineHeightVar})`,
        '--segmented-control-selected-text-decoration': selectedTextDecorationVar
          ? `var(${selectedTextDecorationVar})`
          : 'none',
        '--segmented-control-selected-text-transform': selectedTextTransformVar
          ? `var(${selectedTextTransformVar})`
          : 'none',
        '--segmented-control-selected-font-style': selectedFontStyleVar
          ? `var(${selectedFontStyleVar})`
          : 'normal',
        '--segmented-control-unselected-font-family': `var(${unselectedFontFamilyVar})`,
        '--segmented-control-unselected-font-size': `var(${unselectedFontSizeVar})`,
        '--segmented-control-unselected-font-weight': `var(${unselectedFontWeightVar})`,
        '--segmented-control-unselected-letter-spacing': unselectedLetterSpacingVar
          ? `var(${unselectedLetterSpacingVar})`
          : 'normal',
        '--segmented-control-unselected-line-height': `var(${unselectedLineHeightVar})`,
        '--segmented-control-unselected-text-decoration': unselectedTextDecorationVar
          ? `var(${unselectedTextDecorationVar})`
          : 'none',
        '--segmented-control-unselected-text-transform': unselectedTextTransformVar
          ? `var(${unselectedTextTransformVar})`
          : 'none',
        '--segmented-control-unselected-font-style': unselectedFontStyleVar
          ? `var(${unselectedFontStyleVar})`
          : 'normal',
        '--segmented-control-full-width': fullWidth ? '1' : '0',
        // Ensure root element doesn't become block-level when fullWidth is false
        display: isVertical
          ? fullWidth
            ? 'flex'
            : 'inline-flex'
          : fullWidth
            ? 'flex'
            : 'inline-flex',
        flexDirection: fullWidth ? (isVertical ? 'column' : 'row') : undefined,
        width: fullWidth ? '100%' : 'auto',
        // Explicitly set border-color to prevent white flash
        borderColor: `var(--segmented-control-border-color)`,
        // Disable transitions to prevent flash
        transition: 'none',
        ...(elevationBoxShadow ? { boxShadow: elevationBoxShadow } : {}),
        ...passThroughStyles(mantine?.styles)?.root,
      },
      control: {
        // DO NOT set border: 'none' here — inline styles override CSS !important rules.
        // Border styling is handled entirely by CSS per-state (:not([data-active]) and [data-active]).
        boxShadow: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        // Control width based on fullWidth prop
        flex: fullWidth && !isVertical ? '1 1 0%' : 'none',
        flexBasis: fullWidth && !isVertical ? '0%' : undefined,
        minWidth: fullWidth && !isVertical ? 0 : undefined,
        width: fullWidth && isVertical ? '100%' : 'auto',
        // Disable transitions to prevent flash
        transition: 'none',
        ...passThroughStyles(mantine?.styles)?.control,
      },
      // Apply elevation to the control element when selected, not the indicator
      // We'll use CSS to apply this since Mantine's structure makes it complex
      label: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexGrow: 1, // Always fill the button area for full clickability
        width: '100%', // Always fill the button width for full clickability
        ...passThroughStyles(mantine?.styles)?.label,
      },
      indicator: {
        // Hide Mantine's indicator completely - we apply selected background directly to control element
        // Elevation is applied to the control element, not the indicator
        display: 'none',
        visibility: 'hidden',
        opacity: 0,
        border: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        borderTop: 'none',
        borderBottom: 'none',
        boxShadow: 'none',
        background: 'transparent',
        ...passThroughStyles(mantine?.styles)?.indicator,
      },
      ...passThroughStyles(mantine?.styles),
    } satisfies Record<string, CssVarStyle>,
    style: {
      ...style,
    },
    ...mantine,
    ...props,
  }

  const segmentedControl = <MantineSegmentedControl {...mantineProps} />

  // Always wrap in a div to inject dividers
  return (
    <div
      ref={wrapperRef}
      className="recursica-segmented-control-wrapper"
      style={{
        position: 'relative',
        display: fullWidth ? 'block' : 'inline-block',
        width: fullWidth ? '100%' : 'auto',
        background: 'transparent',
        backgroundColor: 'transparent',
      }}
    >
      {segmentedControl}
      {/* Dividers and tooltips will be added via useEffect */}
    </div>
  )
}
