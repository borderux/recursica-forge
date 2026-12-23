/**
 * Mantine Accordion Implementation
 */

import { useMemo } from 'react'
import { Accordion as MantineAccordion } from '@mantine/core'
import { useThemeMode } from '../../../../modules/theme/ThemeModeContext'
import type { AccordionProps as AdapterAccordionProps } from '../dispatch/Accordion'
import {
  buildComponentCssVarPath,
  getComponentLevelCssVar,
  getComponentTextCssVar,
  getGlobalCssVar,
} from '../../../utils/cssVarNames'
import { getElevationBoxShadow, parseElevationValue } from '../../../utils/brandCssVars'
import { readCssVar, readCssVarResolved } from '../../../../core/css/readCssVar'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import './Accordion.css'
import { passThroughStyle, passThroughStyles } from '../mantinePassThrough'

export default function Accordion({
  items,
  layer = 'layer-0',
  allowMultiple = false,
  openItems,
  onOpenItemsChange,
  onItemToggle: _onItemToggle,
  onToggle: _onToggle,
  elevation,
  className,
  style,
  mantine,
  ...props
}: AdapterAccordionProps & {
  openItems: string[]
  onOpenItemsChange: (openItems: string[]) => void
  onItemToggle: (id: string, open: boolean) => void
}) {
  const { mode } = useThemeMode()
  useCssVarsRevision()

  // Container properties (Accordion)
  const containerBgVar = buildComponentCssVarPath(
    'Accordion',
    'properties',
    'colors',
    layer,
    'background-color',
  )
  const containerBorderVar = buildComponentCssVarPath(
    'Accordion',
    'properties',
    'colors',
    layer,
    'border-color',
  )
  const containerBorderSizeVar = getComponentLevelCssVar('Accordion', 'border-size')
  const containerBorderRadiusVar = getComponentLevelCssVar('Accordion', 'border-radius')
  const containerPaddingVar = getComponentLevelCssVar('Accordion', 'padding')
  const containerMinWidthVar = getComponentLevelCssVar('Accordion', 'min-width')
  const containerMaxWidthVar = getComponentLevelCssVar('Accordion', 'max-width')
  const itemGapVar = getComponentLevelCssVar('Accordion', 'item-gap')
  const dividerSizeVar = getComponentLevelCssVar('Accordion', 'divider-size')
  const dividerColorVar = buildComponentCssVarPath(
    'Accordion',
    'properties',
    'colors',
    layer,
    'divider-color',
  )

  // Elevation - reactive pattern for toolbar control
  const elevationVar = getComponentLevelCssVar('Accordion', 'elevation')
  const elevationValue = readCssVar(elevationVar)
  const elevationFromVar = elevationValue ? parseElevationValue(elevationValue) : undefined

  const componentElevation = elevation ?? elevationFromVar ?? undefined
  const elevationBoxShadow =
    componentElevation && componentElevation !== 'elevation-0'
      ? getElevationBoxShadow(mode, componentElevation)
      : undefined

  // Item properties (AccordionItem, AccordionHeader, AccordionContent split)
  // Header colours — base + interaction states, per appearance (closed→collapsed, open→expanded).
  // Only background differs by appearance; text/icon vary by state. CSS consumes these per state.
  const headerColor = (app: string, state: string, prop: string) =>
    state === 'base'
      ? buildComponentCssVarPath(
          'AccordionHeader',
          'variants',
          'appearance',
          app,
          'properties',
          'colors',
          layer,
          prop,
        )
      : buildComponentCssVarPath(
          'AccordionHeader',
          'variants',
          'appearance',
          app,
          'variants',
          'states',
          state,
          'properties',
          'colors',
          layer,
          prop,
        )
  const headerStateColorVars: Record<string, string> = {}
  for (const state of ['base', 'hover', 'focus', 'disabled']) {
    for (const [key, app] of [
      ['collapsed', 'closed'],
      ['expanded', 'open'],
    ] as const) {
      headerStateColorVars[`--acc-src-text-${state}-${key}`] =
        `var(${headerColor(app, state, 'text-color')})`
      headerStateColorVars[`--acc-src-icon-${state}-${key}`] =
        `var(${headerColor(app, state, 'icon-color')})`
      headerStateColorVars[`--acc-src-bg-${state}-${key}`] =
        `var(${headerColor(app, state, 'background-color')}, transparent)`
      headerStateColorVars[`--acc-src-border-${state}-${key}`] =
        `var(${headerColor(app, state, 'border-color')}, transparent)`
    }
  }
  const headerDisabledOpacityVar = buildComponentCssVarPath(
    'AccordionHeader',
    'variants',
    'appearance',
    'open',
    'variants',
    'states',
    'disabled',
    'properties',
    'opacity',
  )
  const headerBorderSizeVar = getComponentLevelCssVar('AccordionHeader', 'border-size')
  const headerBorderRadiusVar = getComponentLevelCssVar('AccordionHeader', 'border-radius')

  const contentBgVar = buildComponentCssVarPath(
    'AccordionContent',
    'properties',
    'colors',
    layer,
    'background-color',
  )
  const contentTextVar = buildComponentCssVarPath(
    'AccordionContent',
    'properties',
    'colors',
    layer,
    'text-color',
  )
  const itemBorderColorVar = buildComponentCssVarPath(
    'AccordionItem',
    'properties',
    'colors',
    layer,
    'border-color',
  )
  const contentBorderColorVar = buildComponentCssVarPath(
    'AccordionContent',
    'properties',
    'colors',
    layer,
    'border-color',
  )

  const headerPaddingHVar = getComponentLevelCssVar('AccordionHeader', 'horizontal-padding')
  const contentPaddingHVar = getComponentLevelCssVar('AccordionContent', 'horizontal-padding')
  const headerPaddingVVar = getComponentLevelCssVar('AccordionHeader', 'vertical-padding')
  const iconLeftSizeVar = getComponentLevelCssVar('AccordionHeader', 'icon-left-size')
  const iconRightSizeVar = getComponentLevelCssVar('AccordionHeader', 'icon-right-size')
  const iconGapVar = getComponentLevelCssVar('AccordionHeader', 'icon-gap')
  const borderRadiusVar = getComponentLevelCssVar('AccordionItem', 'border-radius')
  const itemMarginVar = getComponentLevelCssVar('AccordionItem', 'margin')
  const itemPaddingVar = getComponentLevelCssVar('AccordionItem', 'padding')
  const contentTopPaddingVar = getComponentLevelCssVar('AccordionContent', 'top-padding')
  const contentBottomPaddingVar = getComponentLevelCssVar('AccordionContent', 'bottom-padding')
  const itemBorderSizeVar = getComponentLevelCssVar('AccordionItem', 'border-size')
  const contentBorderSizeVar = getComponentLevelCssVar('AccordionContent', 'border-size')
  const contentBorderRadiusVar = getComponentLevelCssVar('AccordionContent', 'border-radius')
  const contentMarginVar = getComponentLevelCssVar('AccordionContent', 'margin')
  const formVerticalItemGapVar = getGlobalCssVar('form', 'properties', 'vertical-item-gap', mode)

  // Item elevation - reactive pattern for toolbar control
  const itemElevationVar = getComponentLevelCssVar('AccordionItem', 'elevation')
  const itemElevationValue = readCssVar(itemElevationVar)
  const itemElevationFromVar = itemElevationValue
    ? parseElevationValue(itemElevationValue)
    : undefined

  const itemElevationBoxShadow =
    itemElevationFromVar && itemElevationFromVar !== 'elevation-0'
      ? getElevationBoxShadow(mode, itemElevationFromVar)
      : undefined

  // Content elevation - reactive pattern for toolbar control
  const contentElevationVar = getComponentLevelCssVar('AccordionContent', 'elevation')
  const contentElevationValue = readCssVar(contentElevationVar)
  const contentElevationFromVar = contentElevationValue
    ? parseElevationValue(contentElevationValue)
    : undefined

  const contentElevationBoxShadow =
    contentElevationFromVar && contentElevationFromVar !== 'elevation-0'
      ? getElevationBoxShadow(mode, contentElevationFromVar)
      : undefined

  // Header elevation - reactive pattern for toolbar control
  const headerElevationVar = getComponentLevelCssVar('AccordionHeader', 'elevation')
  const headerElevationValue = readCssVar(headerElevationVar)
  const headerElevationFromVar = headerElevationValue
    ? parseElevationValue(headerElevationValue)
    : undefined

  const headerElevationBoxShadow =
    headerElevationFromVar && headerElevationFromVar !== 'elevation-0'
      ? getElevationBoxShadow(mode, headerElevationFromVar)
      : undefined

  // Get header text properties
  const headerFontFamilyVar = getComponentTextCssVar('AccordionHeader', 'text', 'font-family')
  const headerFontSizeVar = getComponentTextCssVar('AccordionHeader', 'text', 'font-size')
  const headerFontWeightVar = getComponentTextCssVar('AccordionHeader', 'text', 'font-weight')
  const headerLetterSpacingVar = getComponentTextCssVar('AccordionHeader', 'text', 'letter-spacing')
  const headerLineHeightVar = getComponentTextCssVar('AccordionHeader', 'text', 'line-height')
  const headerTextDecorationVar = getComponentTextCssVar(
    'AccordionHeader',
    'text',
    'text-decoration',
  )
  const headerTextTransformVar = getComponentTextCssVar('AccordionHeader', 'text', 'text-transform')
  const headerFontStyleVar = getComponentTextCssVar('AccordionHeader', 'text', 'font-style')

  // Get content text properties
  const contentFontFamilyVar = getComponentTextCssVar('AccordionContent', 'text', 'font-family')
  const contentFontSizeVar = getComponentTextCssVar('AccordionContent', 'text', 'font-size')
  const contentFontWeightVar = getComponentTextCssVar('AccordionContent', 'text', 'font-weight')
  const contentLetterSpacingVar = getComponentTextCssVar(
    'AccordionContent',
    'text',
    'letter-spacing',
  )
  const contentLineHeightVar = getComponentTextCssVar('AccordionContent', 'text', 'line-height')
  const contentTextDecorationVar = getComponentTextCssVar(
    'AccordionContent',
    'text',
    'text-decoration',
  )
  const contentTextTransformVar = getComponentTextCssVar(
    'AccordionContent',
    'text',
    'text-transform',
  )
  const contentFontStyleVar = getComponentTextCssVar('AccordionContent', 'text', 'font-style')

  // Read resolved CSS variable values for use in Mantine's styles prop
  // Mantine's styles prop may not resolve CSS variables properly, so we use resolved values
  const headerFontWeight = readCssVarResolved(headerFontWeightVar) || '400'
  const headerFontFamily = readCssVarResolved(headerFontFamilyVar) || undefined
  const headerFontSize = readCssVarResolved(headerFontSizeVar) || undefined
  const headerFontStyle = readCssVarResolved(headerFontStyleVar) || undefined
  const headerLetterSpacing = readCssVarResolved(headerLetterSpacingVar) || undefined
  const headerLineHeight = readCssVarResolved(headerLineHeightVar) || undefined
  const headerTextDecoration = readCssVarResolved(headerTextDecorationVar) || undefined
  const headerTextTransform = readCssVarResolved(headerTextTransformVar) || undefined

  const value = allowMultiple ? openItems : openItems[0] || null

  const mantineStyles = useMemo(() => {
    const controlStyles = {
      border: 'none',
      borderTop: 'none',
      borderBottom: 'none',
      borderLeft: 'none',
      borderRight: 'none',
      ...(headerFontFamily && { fontFamily: headerFontFamily }),
      ...(headerFontSize && { fontSize: headerFontSize }),
      fontWeight: headerFontWeight,
      ...(headerFontStyle && { fontStyle: headerFontStyle }),
      ...(headerLetterSpacing && { letterSpacing: headerLetterSpacing }),
      ...(headerLineHeight && { lineHeight: headerLineHeight }),
      ...(headerTextDecoration && { textDecoration: headerTextDecoration }),
      ...(headerTextTransform && { textTransform: headerTextTransform }),
    }
    // Merge with mantine?.styles, ensuring our control styles override any existing ones
    // We spread mantine?.styles first, then override with our control styles
    const passThrough = passThroughStyles(mantine?.styles)
    return {
      ...passThrough,
      root: {
        ...passThrough?.root,
        border: `var(--accordion-border-size, 1px) solid var(--accordion-border)`,
        borderRadius: `var(--accordion-border-radius)`,
        background: `var(--accordion-bg)`,
      },
      item: {
        ...passThrough?.item,
        border: 'none',
        borderTop: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
        borderRight: 'none',
      },
      control: {
        ...passThrough?.control,
        ...controlStyles, // Our styles come last to ensure they override
      },
    }
  }, [
    headerFontWeight,
    headerFontFamily,
    headerFontSize,
    headerFontStyle,
    headerLetterSpacing,
    headerLineHeight,
    headerTextDecoration,
    headerTextTransform,
    mantine?.styles,
  ])

  return (
    <MantineAccordion
      multiple={allowMultiple}
      value={value}
      onChange={(nextValue) => {
        const nextOpenItems = Array.isArray(nextValue) ? nextValue : nextValue ? [nextValue] : []
        onOpenItemsChange(nextOpenItems)
      }}
      className={`recursica-accordion mantine-accordion ${className || ''}`}
      style={{
        // Container properties
        '--accordion-bg': `var(${containerBgVar})`,
        '--accordion-border': `var(${containerBorderVar})`,
        '--accordion-border-size': `var(${containerBorderSizeVar})`,
        '--accordion-border-radius': `var(${containerBorderRadiusVar})`,
        '--accordion-padding': `var(${containerPaddingVar})`,
        '--accordion-min-width': `var(${containerMinWidthVar})`,
        '--accordion-max-width': `var(${containerMaxWidthVar})`,
        '--accordion-item-gap': `var(${itemGapVar})`,
        boxShadow: elevationBoxShadow,
        // Item properties
        ...headerStateColorVars,
        '--accordion-item-header-disabled-opacity': `var(${headerDisabledOpacityVar}, 1)`,
        '--accordion-header-border-size': `var(${headerBorderSizeVar})`,
        '--accordion-header-border-radius': `var(${headerBorderRadiusVar})`,
        '--accordion-header-box-shadow': headerElevationBoxShadow || 'none',
        '--accordion-item-divider-color': `var(${dividerColorVar})`,
        '--accordion-item-content-bg': `var(${contentBgVar})`,
        '--accordion-item-content-text': `var(${contentTextVar})`,
        '--accordion-item-header-padding-horizontal': `var(${headerPaddingHVar})`,
        '--accordion-item-content-padding-horizontal': `var(${contentPaddingHVar})`,
        '--accordion-item-header-padding-vertical': `var(${headerPaddingVVar})`,
        '--accordion-item-divider-size': `var(${dividerSizeVar})`,
        '--accordion-item-icon-left-size': `var(${iconLeftSizeVar})`,
        '--accordion-item-icon-right-size': `var(${iconRightSizeVar})`,
        '--accordion-item-icon-gap': `var(${iconGapVar})`,
        '--accordion-item-border-radius': `var(${borderRadiusVar})`,
        '--accordion-item-margin': `var(${itemMarginVar})`,
        '--accordion-item-padding': `var(${itemPaddingVar})`,
        '--accordion-item-content-top-padding': `var(${contentTopPaddingVar})`,
        '--accordion-item-content-bottom-padding': `var(${contentBottomPaddingVar})`,
        '--accordion-item-border-size': `var(${itemBorderSizeVar})`,
        '--accordion-item-border-color': `var(${itemBorderColorVar})`,
        '--accordion-item-content-border-size': `var(${contentBorderSizeVar})`,
        '--accordion-item-content-border-color': `var(${contentBorderColorVar})`,
        '--accordion-item-content-border-radius': `var(${contentBorderRadiusVar})`,
        '--accordion-item-content-margin': `var(${contentMarginVar})`,
        // Header text properties
        '--accordion-item-header-font-family': `var(${headerFontFamilyVar})`,
        '--accordion-item-header-font-size': `var(${headerFontSizeVar})`,
        '--accordion-item-header-font-weight': `var(${headerFontWeightVar})`,
        '--accordion-item-header-letter-spacing': headerLetterSpacingVar
          ? `var(${headerLetterSpacingVar})`
          : 'normal',
        '--accordion-item-header-line-height': `var(${headerLineHeightVar})`,
        '--accordion-item-header-text-decoration': `var(${headerTextDecorationVar}, none)`,
        '--accordion-item-header-text-transform': `var(${headerTextTransformVar}, none)`,
        '--accordion-item-header-font-style': `var(${headerFontStyleVar}, normal)`,
        // Content text properties
        '--accordion-item-content-font-family': `var(${contentFontFamilyVar})`,
        '--accordion-item-content-font-size': `var(${contentFontSizeVar})`,
        '--accordion-item-content-font-weight': `var(${contentFontWeightVar})`,
        '--accordion-item-content-letter-spacing': contentLetterSpacingVar
          ? `var(${contentLetterSpacingVar})`
          : 'normal',
        '--accordion-item-content-line-height': `var(${contentLineHeightVar})`,
        '--accordion-item-content-text-decoration': `var(${contentTextDecorationVar}, none)`,
        '--accordion-item-content-text-transform': `var(${contentTextTransformVar}, none)`,
        '--accordion-item-content-font-style': `var(${contentFontStyleVar}, normal)`,
        // Form vertical item gap for accordion content spacing
        '--accordion-item-content-gap': `var(${formVerticalItemGapVar})`,
        ...style,
      }}
      styles={mantineStyles}
      {...mantine}
      {...props}
    >
      {items.map((item) => {
        const isOpen = openItems.includes(item.id)
        const ItemIcon = item.icon
        const titleWithIcon = ItemIcon ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--accordion-item-icon-gap, 8px)',
            }}
          >
            <div
              style={{
                flexShrink: 0,
                color: `var(--accordion-header-icon)`,
                width: 'var(--accordion-item-icon-left-size, 16px)',
                height: 'var(--accordion-item-icon-left-size, 16px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ItemIcon style={{ width: '100%', height: '100%', display: 'block' }} />
            </div>
            <span>{item.title}</span>
          </div>
        ) : (
          item.title
        )
        return (
          <MantineAccordion.Item
            key={item.id}
            value={item.id}
            data-open={isOpen}
            {...(item.disabled ? { 'data-disabled': true } : {})}
            style={{
              boxShadow: itemElevationBoxShadow,
              ...passThroughStyle(mantine?.itemStyle),
            }}
          >
            <MantineAccordion.Control
              style={{
                border: 'none',
                borderTop: 'none',
                borderBottom: 'none',
                borderLeft: 'none',
                borderRight: 'none',
              }}
            >
              {titleWithIcon}
            </MantineAccordion.Control>
            <MantineAccordion.Panel style={{ boxShadow: contentElevationBoxShadow }}>
              {item.content}
            </MantineAccordion.Panel>
          </MantineAccordion.Item>
        )
      })}
    </MantineAccordion>
  )
}
