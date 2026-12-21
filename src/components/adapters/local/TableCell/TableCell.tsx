/**
 * Mantine TableCell Implementation
 */

import { Table as MantineTable } from '@mantine/core'
import type { TableCellProps as AdapterTableCellProps } from '../dispatch/TableCell'
import {
  getComponentLevelCssVar,
  buildComponentCssVarPath,
  getComponentTextCssVar,
} from '../../../utils/cssVarNames'
import './TableCell.css'

export default function TableCell({
  children,
  isHeader,
  layer = 'layer-0',
  className,
  style,
  disabled = false,
  variant,
  mantine,
  ...props
}: AdapterTableCellProps) {
  const paddingHVar = getComponentLevelCssVar('TableCell', 'padding-horizontal')
  const paddingVVar = getComponentLevelCssVar('TableCell', 'padding-vertical')
  const maxWidthVar = getComponentLevelCssVar('TableCell', 'max-width')

  const isCurrency = variant === 'currency'
  const textStyleKey = isCurrency ? 'currency-style' : 'text-style'

  const textFamilyVar = getComponentTextCssVar('TableCell', textStyleKey, 'font-family')
  const textSizeVar = getComponentTextCssVar('TableCell', textStyleKey, 'font-size')
  const textWeightVar = getComponentTextCssVar('TableCell', textStyleKey, 'font-weight')
  const textStyleVar = getComponentTextCssVar('TableCell', textStyleKey, 'font-style')
  const textLetterSpacingVar = getComponentTextCssVar('TableCell', textStyleKey, 'letter-spacing')
  const textLineHeightVar = getComponentTextCssVar('TableCell', textStyleKey, 'line-height')
  const textCaseVar = getComponentTextCssVar('TableCell', textStyleKey, 'text-transform')
  const textDecorationVar = getComponentTextCssVar('TableCell', textStyleKey, 'text-decoration')
  const textAlignVar = getComponentTextCssVar('TableCell', textStyleKey, 'text-align')

  // Enabled colours are the base; disabled colours live under variants.states.disabled.
  const cellBase = (prop: string) =>
    buildComponentCssVarPath('TableCell', 'properties', 'colors', layer, prop)
  const cellDisabled = (prop: string) =>
    buildComponentCssVarPath(
      'TableCell',
      'variants',
      'states',
      'disabled',
      'properties',
      'colors',
      layer,
      prop,
    )
  const textColorVar = disabled ? cellDisabled('text-color') : cellBase('text-color')
  const cellColorVar = disabled ? cellDisabled('cell-color') : cellBase('cell-color')
  // Disabled cells are dimmed by the global theme disabled opacity ({brand.states.disabled}).
  const disabledOpacityVar = buildComponentCssVarPath(
    'TableCell',
    'variants',
    'states',
    'disabled',
    'properties',
    'opacity',
  )

  const Component = isHeader ? MantineTable.Th : MantineTable.Td

  return (
    <Component
      className={`recursica-table-cell mantine-table-cell ${disabled ? 'disabled' : ''} ${className || ''}`}
      style={{
        '--table-cell-padding-h': `var(${paddingHVar})`,
        '--table-cell-padding-v': `var(${paddingVVar})`,
        '--table-cell-max-width': `var(${maxWidthVar})`,
        '--table-cell-bg': `var(${cellColorVar})`,
        '--table-cell-color': `var(${textColorVar})`,
        '--table-cell-font-family': `var(${textFamilyVar})`,
        '--table-cell-font-size': `var(${textSizeVar})`,
        '--table-cell-font-weight': `var(${textWeightVar})`,
        '--table-cell-font-style': `var(${textStyleVar})`,
        '--table-cell-letter-spacing': `var(${textLetterSpacingVar})`,
        '--table-cell-line-height': `var(${textLineHeightVar})`,
        '--table-cell-text-case': `var(${textCaseVar})`,
        '--table-cell-text-decoration': `var(${textDecorationVar})`,
        '--table-cell-text-align': `var(${textAlignVar})`,
        ...(disabled ? { opacity: `var(${disabledOpacityVar})` } : {}),
        ...style,
      }}
      {...mantine}
      {...props}
    >
      {children}
    </Component>
  )
}
