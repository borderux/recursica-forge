/**
 * Mantine TableFooter Implementation
 */

import { Table as MantineTable } from '@mantine/core'
import type { TableFooterProps as AdapterTableFooterProps } from '../dispatch/TableFooter'
import {
  getComponentLevelCssVar,
  buildComponentCssVarPath,
  getComponentTextCssVar,
} from '../../../utils/cssVarNames'
import './TableFooter.css'

export default function TableFooter({
  children,
  layer = 'layer-0',
  className,
  style,
  disabled = false,
  variant,
  mantine,
  ...props
}: AdapterTableFooterProps) {
  const paddingHVar = getComponentLevelCssVar('TableFooter', 'padding-horizontal')
  const paddingVVar = getComponentLevelCssVar('TableFooter', 'padding-vertical')
  const verticalMarginVar = getComponentLevelCssVar('TableFooter', 'vertical-margin')
  const horizontalDividerSizeVar = getComponentLevelCssVar('TableFooter', 'horizontal-divider-size')
  const verticalDividerSizeVar = getComponentLevelCssVar('TableFooter', 'vertical-divider-size')

  // Currency footers use the footer's own currency-style text token set, mirroring how
  // TableCell reads its own currency-style (rather than borrowing TableCell's).
  const isCurrency = variant === 'currency'
  const textStyleKey = isCurrency ? 'currency-style' : 'text-style'

  const textFamilyVar = getComponentTextCssVar('TableFooter', textStyleKey, 'font-family')
  const textSizeVar = getComponentTextCssVar('TableFooter', textStyleKey, 'font-size')
  const textWeightVar = getComponentTextCssVar('TableFooter', textStyleKey, 'font-weight')
  const textStyleVar = getComponentTextCssVar('TableFooter', textStyleKey, 'font-style')
  const textLetterSpacingVar = getComponentTextCssVar('TableFooter', textStyleKey, 'letter-spacing')
  const textLineHeightVar = getComponentTextCssVar('TableFooter', textStyleKey, 'line-height')
  const textCaseVar = getComponentTextCssVar('TableFooter', textStyleKey, 'text-transform')
  const textDecorationVar = getComponentTextCssVar('TableFooter', textStyleKey, 'text-decoration')

  const footerBase = (prop: string) =>
    buildComponentCssVarPath('TableFooter', 'properties', 'colors', layer, prop)
  const footerDisabled = (prop: string) =>
    buildComponentCssVarPath(
      'TableFooter',
      'variants',
      'states',
      'disabled',
      'properties',
      'colors',
      layer,
      prop,
    )
  const textColorVar = disabled ? footerDisabled('text-color') : footerBase('text-color')
  const cellColorVar = disabled ? footerDisabled('cell-color') : footerBase('cell-color')
  const horizontalDividerColorVar = buildComponentCssVarPath(
    'TableFooter',
    'properties',
    'colors',
    layer,
    'horizontal-divider-color',
  )
  const verticalDividerColorVar = buildComponentCssVarPath(
    'TableFooter',
    'properties',
    'colors',
    layer,
    'vertical-divider-color',
  )

  return (
    <MantineTable.Td
      className={`recursica-table-footer mantine-table-footer ${disabled ? 'disabled' : ''} ${className || ''}`}
      style={{
        '--table-footer-padding-h': `var(${paddingHVar})`,
        '--table-footer-padding-v': `var(${paddingVVar})`,
        '--table-footer-vertical-margin': `var(${verticalMarginVar})`,
        '--table-footer-horizontal-divider-size': `var(${horizontalDividerSizeVar})`,
        '--table-footer-horizontal-divider-color': `var(${horizontalDividerColorVar})`,
        '--table-footer-vertical-divider-size': `var(${verticalDividerSizeVar})`,
        '--table-footer-vertical-divider-color': `var(${verticalDividerColorVar})`,
        '--table-footer-bg': `var(${cellColorVar})`,
        '--table-footer-color': `var(${textColorVar})`,
        '--table-footer-font-family': `var(${textFamilyVar})`,
        '--table-footer-font-size': `var(${textSizeVar})`,
        '--table-footer-font-weight': `var(${textWeightVar})`,
        '--table-footer-font-style': `var(${textStyleVar})`,
        '--table-footer-letter-spacing': `var(${textLetterSpacingVar})`,
        '--table-footer-line-height': `var(${textLineHeightVar})`,
        '--table-footer-text-case': `var(${textCaseVar})`,
        '--table-footer-text-decoration': `var(${textDecorationVar})`,
        ...style,
      }}
      {...mantine}
      {...props}
    >
      <div className="recursica-table-footer-content">{children}</div>
    </MantineTable.Td>
  )
}
