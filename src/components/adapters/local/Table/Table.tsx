/**
 * Mantine Table Implementation
 */

import { Table as MantineTable } from '@mantine/core'
import type { TableProps as AdapterTableProps } from '../dispatch/Table'
import { getComponentLevelCssVar, buildComponentCssVarPath } from '../../../utils/cssVarNames'
import './Table.css'

export default function Table({
  children,
  layer = 'layer-0',
  className,
  style,
  mantine,
  ...props
}: AdapterTableProps) {
  const borderColorVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'colors',
    layer,
    'border-color',
  )
  const stripedColorVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'colors',
    layer,
    'striped-color',
  )
  const stripedOpacityVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'opacities',
    layer,
    'striped-opacity',
  )
  // Row hover is driven by the global theme hover state (Theme › States), not a per-component
  // override — see Table.css.
  const selectedColorVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'colors',
    layer,
    'selected-color',
  )
  const selectedOpacityVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'opacities',
    layer,
    'selected-opacity',
  )

  const paddingVar = getComponentLevelCssVar('Table', 'padding')
  const rowPaddingVar = getComponentLevelCssVar('Table', 'row-padding')
  const borderSizeVar = getComponentLevelCssVar('Table', 'border-size')
  const borderRadiusVar = getComponentLevelCssVar('Table', 'border-radius')
  const rowDividerSizeVar = getComponentLevelCssVar('Table', 'row-divider-size')
  const rowDividerColorVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'colors',
    layer,
    'row-divider-color',
  )
  const columnDividerSizeVar = getComponentLevelCssVar('Table', 'column-divider-size')
  const columnDividerColorVar = buildComponentCssVarPath(
    'Table',
    'properties',
    'colors',
    layer,
    'column-divider-color',
  )

  return (
    <div
      className="recursica-table-outer-wrapper"
      style={{
        padding: `var(${paddingVar})`,
        ...style,
      }}
    >
      <div
        className="recursica-table-inner-wrapper"
        style={{
          '--table-border-color': `var(${borderColorVar})`,
          '--table-border-size': `var(${borderSizeVar})`,
          '--table-border-radius': `var(${borderRadiusVar})`,
        }}
      >
        <MantineTable
          className={`recursica-table mantine-table ${className || ''}`}
          style={{
            '--table-striped-color': `var(${stripedColorVar})`,
            '--table-striped-opacity': `var(${stripedOpacityVar})`,
            '--table-selected-color': `var(${selectedColorVar})`,
            '--table-selected-opacity': `var(${selectedOpacityVar})`,
            '--table-row-padding': `var(${rowPaddingVar})`,
            '--table-row-divider-size': `var(${rowDividerSizeVar})`,
            '--table-row-divider-color': `var(${rowDividerColorVar})`,
            '--table-column-divider-size': `var(${columnDividerSizeVar})`,
            '--table-column-divider-color': `var(${columnDividerColorVar})`,
          }}
          {...mantine}
          {...props}
        >
          {children}
        </MantineTable>
      </div>
    </div>
  )
}
