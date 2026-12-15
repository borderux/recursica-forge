/**
 * AssistiveElement Component Adapter
 *
 * Unified AssistiveElement component that renders the appropriate library implementation
 * based on the current UI kit selection.
 * Used for help text and error text in forms.
 */

import { Suspense } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { useCssVarsRevision } from '../../../hooks/useCssVar'
import {
  buildComponentCssVarPath,
  getComponentLevelCssVar,
  getComponentTextCssVar,
} from '../../../utils/cssVarNames'
import { readCssVar } from '../../../../core/css/readCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type AssistiveElementProps = {
  text: string
  variant?: 'help' | 'error'
  icon?: React.ReactNode
  layer?: ComponentLayer
  className?: string
  style?: React.CSSProperties
  id?: string
} & LibrarySpecificProps

export function AssistiveElement({
  text,
  variant = 'help',
  icon,
  layer = 'layer-0',
  className,
  style,
  mantine,
}: AssistiveElementProps) {
  const Component = useComponent('AssistiveElement')

  // Get text CSS variables for reactive updates
  const textFontSizeVar = getComponentTextCssVar('AssistiveElement', 'text', 'font-size')
  const textFontFamilyVar = getComponentTextCssVar('AssistiveElement', 'text', 'font-family')
  const textFontWeightVar = getComponentTextCssVar('AssistiveElement', 'text', 'font-weight')
  const textLetterSpacingVar = getComponentTextCssVar('AssistiveElement', 'text', 'letter-spacing')
  const textLineHeightVar = getComponentTextCssVar('AssistiveElement', 'text', 'line-height')
  const textTextDecorationVar = getComponentTextCssVar(
    'AssistiveElement',
    'text',
    'text-decoration',
  )
  const textTextTransformVar = getComponentTextCssVar('AssistiveElement', 'text', 'text-transform')
  const textFontStyleVar = getComponentTextCssVar('AssistiveElement', 'text', 'font-style')

  // Get CSS variables for size
  const iconSizeVar = getComponentLevelCssVar('AssistiveElement', 'icon-size')
  const iconTextGapVar = getComponentLevelCssVar('AssistiveElement', 'icon-text-gap')
  const topMarginVar = getComponentLevelCssVar('AssistiveElement', 'top-margin')

  // Re-render when the text CSS variables read below change
  useCssVarsRevision()

  // Get CSS variables for colors (variant-specific)
  const textColorVar = buildComponentCssVarPath(
    'AssistiveElement',
    'variants',
    'types',
    variant,
    'properties',
    'colors',
    layer,
    'text-color',
  )
  const iconColorVar = buildComponentCssVarPath(
    'AssistiveElement',
    'variants',
    'types',
    variant,
    'properties',
    'colors',
    layer,
    'icon-color',
  )

  if (!Component) {
    // Fallback to native HTML element
    return (
      <div
        className={className}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: `var(${iconTextGapVar})`,
          marginTop: `var(${topMarginVar})`,
          ...style,
        }}
      >
        {icon && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: `var(${iconSizeVar})`,
              height: `var(${iconSizeVar})`,
              flexShrink: 0,
              color: `var(${iconColorVar})`,
            }}
          >
            {icon}
          </span>
        )}
        <span
          style={{
            color: `var(${textColorVar})`,
            fontSize: `var(${textFontSizeVar})`,
            fontFamily: `var(${textFontFamilyVar})`,
            fontWeight: `var(${textFontWeightVar})`,
            fontStyle: textFontStyleVar
              ? ((readCssVar(textFontStyleVar) || 'normal') as any)
              : 'normal',
            letterSpacing: textLetterSpacingVar ? `var(${textLetterSpacingVar})` : undefined,
            lineHeight: `var(${textLineHeightVar})`,
            textDecoration: (readCssVar(textTextDecorationVar) || 'none') as any,
            textTransform: (readCssVar(textTextTransformVar) || 'none') as any,
            minWidth: 0,
            flex: '1 1 0%',
            minHeight: `var(${iconSizeVar})`,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {text}
        </span>
      </div>
    )
  }

  return (
    <Suspense fallback={<span />}>
      <Component
        text={text}
        variant={variant}
        icon={icon}
        layer={layer}
        className={className}
        style={style}
        mantine={mantine}
      />
    </Suspense>
  )
}
