/**
 * Mantine TransferList Implementation
 * 
 * Built from Recursica components (TextField, CheckboxItem, CheckboxGroup, Badge, Button, Label).
 * This is a composite component — it doesn't wrap a Mantine TransferList
 * (which doesn't exist in Mantine v8), but uses Recursica's own components
 * styled with CSS variables.
 */

import { useMemo } from 'react'
import { TextField } from '../dispatch/TextField'
import { CheckboxItem } from '../dispatch/CheckboxItem'
import { CheckboxGroup } from '../dispatch/CheckboxGroup'
import { Badge } from '../dispatch/Badge'
import { Button } from '../dispatch/Button'
import { iconNameToReactComponent } from '../../../../modules/components/iconUtils'
import { getComponentLevelCssVar, buildComponentCssVarPath } from '../../../utils/cssVarNames'
import { useCssVar, useRawCssVar } from '../../../hooks/useCssVar'
import type { TransferListItem, TransferListData } from '../dispatch/TransferList'
import type { ComponentLayer } from '../../../registry/types'
import './TransferList.css'

interface MantineTransferListProps {
    data: TransferListData
    onChange: (data: TransferListData) => void
    sourceLabel: string
    targetLabel: string
    state: string
    layer: ComponentLayer
    searchable: boolean
    searchPlaceholder: string
    sourceSearch: string
    targetSearch: string
    onSourceSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    onTargetSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void
    sourceSelected: Set<string>
    targetSelected: Set<string>
    onToggleSourceItem: (value: string) => void
    onToggleTargetItem: (value: string) => void
    onTransferToTarget: () => void
    onTransferToSource: () => void
    onTransferAllToTarget: () => void
    onTransferAllToSource: () => void
    filteredSource: TransferListItem[]
    filteredTarget: TransferListItem[]
    mantine?: Record<string, any>
}

// Group items by their group property
function groupItems(items: TransferListItem[]) {
    const groups: Record<string, TransferListItem[]> = {}
    const ungrouped: TransferListItem[] = []

    items.forEach(item => {
        if (item.group) {
            if (!groups[item.group]) groups[item.group] = []
            groups[item.group].push(item)
        } else {
            ungrouped.push(item)
        }
    })

    return { groups, ungrouped }
}

// Render item list (shared between source and target)
function renderItems(
    items: TransferListItem[],
    selected: Set<string>,
    onToggle: (value: string) => void,
    isDisabled: boolean,
    layer: ComponentLayer,
    search: string,
) {
    const { groups, ungrouped } = groupItems(items)
    const groupNames = Object.keys(groups).sort()

    return (
        <div className="recursica-transfer-list-items">
            {items.length === 0 && (
                <div className="recursica-transfer-list-empty">
                    {search ? 'No matching items' : 'No items'}
                </div>
            )}

            {/* Ungrouped items */}
            {ungrouped.map(item => (
                <div
                    key={item.value}
                    className="recursica-transfer-list-item"
                >
                    <CheckboxItem
                        checked={selected.has(item.value)}
                        onChange={() => onToggle(item.value)}
                        disabled={isDisabled}
                        label={item.label}
                        layer={layer}
                    />
                </div>
            ))}

            {/* Grouped items using CheckboxGroup */}
            {groupNames.map(groupName => {
                const groupValues = groups[groupName].map(item => item.value)
                return (
                    <div key={groupName} className="recursica-transfer-list-group">
                        <CheckboxGroup
                            value={groupValues.filter(v => selected.has(v))}
                            // The one value whose membership changed is the item that was toggled.
                            onChange={(next) => groupValues.filter(v => next.includes(v) !== selected.has(v)).forEach(onToggle)}
                            label={groupName}
                            layout="stacked"
                            orientation="vertical"
                            layer={layer}
                            labelSize="small"
                        >
                            {groups[groupName].map(item => (
                                <div
                                    key={item.value}
                                    className="recursica-transfer-list-item"
                                >
                                    <CheckboxItem
                                        value={item.value}
                                        disabled={isDisabled}
                                        label={item.label}
                                        layer={layer}
                                    />
                                </div>
                            ))}
                        </CheckboxGroup>
                    </div>
                )
            })}
        </div>
    )
}

export default function TransferList({
    data,
    onChange,
    sourceLabel,
    targetLabel,
    state,
    layer,
    searchable,
    searchPlaceholder,
    sourceSearch,
    targetSearch,
    onSourceSearchChange,
    onTargetSearchChange,
    sourceSelected,
    targetSelected,
    onToggleSourceItem,
    onToggleTargetItem,
    onTransferToTarget,
    onTransferToSource,
    onTransferAllToTarget,
    onTransferAllToSource,
    filteredSource,
    filteredTarget,
}: MantineTransferListProps) {
    const isDisabled = state === 'disabled'

    // Icons
    const FilterIcon = useMemo(() => iconNameToReactComponent('funnel-simple'), [])
    const ChevronRightIcon = useMemo(() => iconNameToReactComponent('chevron-right'), [])
    const ChevronLeftIcon = useMemo(() => iconNameToReactComponent('chevron-left'), [])
    const ChevronsRightIcon = useMemo(() => iconNameToReactComponent('chevron-double-right'), [])
    const ChevronsLeftIcon = useMemo(() => iconNameToReactComponent('chevron-double-left'), [])

    // Count display text
    const sourceCountText = sourceSelected.size > 0
        ? `${sourceSelected.size} / ${data[0].length}`
        : `${data[0].length}`
    const targetCountText = targetSelected.size > 0
        ? `${targetSelected.size} / ${data[1].length}`
        : `${data[1].length}`

    // Heading level from CSS var (dropdown writes here)
    const headerStyleVar = getComponentLevelCssVar('TransferList', 'header-style')
    const rawHeaderStyleValue = useRawCssVar(headerStyleVar, 'h4') as string
    let headerStyleValue = 'h4'
    if (rawHeaderStyleValue.startsWith('{brand.typography.')) {
        headerStyleValue = rawHeaderStyleValue.replace(/^\{brand\.typography\.(.+)\}$/, '$1')
    } else if (rawHeaderStyleValue.includes('--recursica_brand_typography_')) {
        const match = /--recursica_brand_typography_([^)]+)/.exec(rawHeaderStyleValue)
        if (match) {
            headerStyleValue = match[1].replace(/-font-size$/, "")
        }
    } else {
        headerStyleValue = rawHeaderStyleValue
    }
    const HeadingTag = (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(headerStyleValue) ? headerStyleValue : 'h4') as keyof JSX.IntrinsicElements

    // Border CSS vars
    const stateName = state  // Use state name directly so custom variants target their own CSS vars
    const borderRadiusVar = getComponentLevelCssVar('TransferList', 'border-radius')
    const borderSizeVar = buildComponentCssVarPath('TransferList', 'variants', 'states', stateName, 'properties', 'border-size')
    const borderColorVar = buildComponentCssVarPath('TransferList', 'variants', 'states', stateName, 'properties', 'colors', layer, 'border-color')

    // Background + header-color CSS vars
    const backgroundVar = buildComponentCssVarPath('TransferList', 'variants', 'states', stateName, 'properties', 'colors', layer, 'background-color')
    const headerColorVar = buildComponentCssVarPath('TransferList', 'variants', 'states', stateName, 'properties', 'colors', layer, 'header-color')

    const containerVars = {
        '--transfer-list-border-radius': `var(${borderRadiusVar}, 8px)`,
        '--transfer-list-border-size': `var(${borderSizeVar}, 1px)`,
        '--transfer-list-border-color': `var(${borderColorVar}, rgba(128, 128, 128, 0.3))`,
        '--transfer-list-background': `var(${backgroundVar}, transparent)`,
        '--transfer-list-header-color': `var(${headerColorVar})`,
        '--transfer-list-h-padding': `var(${getComponentLevelCssVar('TransferList', 'horizontal-padding')}, 12px)`,
        '--transfer-list-v-padding': `var(${getComponentLevelCssVar('TransferList', 'vertical-padding')}, 8px)`,
        '--transfer-list-gap': `var(${getComponentLevelCssVar('TransferList', 'gap')}, 12px)`,
        '--transfer-list-title-filter-gap': `var(${getComponentLevelCssVar('TransferList', 'title-filter-gap')}, 4px)`,
        '--transfer-list-filter-items-gap': `var(${getComponentLevelCssVar('TransferList', 'filter-items-gap')}, 4px)`,
        '--transfer-list-height': `var(${getComponentLevelCssVar('TransferList', 'height')}, 200px)`,
        '--transfer-list-width': `var(${getComponentLevelCssVar('TransferList', 'width')}, 200px)`,
    } as React.CSSProperties

    const headerStyle = {
        fontFamily: `var(--recursica_brand_typography_${headerStyleValue}-font-family)`,
        fontSize: `var(--recursica_brand_typography_${headerStyleValue}-font-size)`,
        fontWeight: `var(--recursica_brand_typography_${headerStyleValue}-font-weight)`,
        letterSpacing: `var(--recursica_brand_typography_${headerStyleValue}-font-letter-spacing)`,
        lineHeight: `var(--recursica_brand_typography_${headerStyleValue}-line-height)`,
        textDecoration: `var(--recursica_brand_typography_${headerStyleValue}-text-decoration)`,
        textTransform: `var(--recursica_brand_typography_${headerStyleValue}-text-transform)` as any,
    } as React.CSSProperties

    return (
        <div className={`recursica-transfer-list ${state === 'error' ? 'recursica-transfer-list--error' : ''} ${isDisabled ? 'recursica-transfer-list--disabled' : ''}`} style={containerVars}>
            <div className="recursica-transfer-list-body">
                {/* Source pane */}
                <div className="recursica-transfer-list-pane">
                    {/* Pane header with title and badge count */}
                    <div className="recursica-transfer-list-pane-header">
                        <HeadingTag className="recursica-transfer-list-title" style={headerStyle}>
                            {sourceLabel}
                        </HeadingTag>
                        <Badge size="small" layer={layer}>
                            {sourceCountText}
                        </Badge>
                    </div>

                    {/* Search + transfer buttons row: [Search] [>] [>>] */}
                    <div className="recursica-transfer-list-toolbar">
                        {searchable && (
                            <div className="recursica-transfer-list-search">
                                <TextField
                                    placeholder={searchPlaceholder}
                                    value={sourceSearch}
                                    onChange={onSourceSearchChange}
                                    state={isDisabled ? 'disabled' : 'default'}
                                    layer={layer}
                                    disableTopBottomMargin
                                    leadingIcon={FilterIcon ? <FilterIcon /> : <span>🔍</span>}
                                />
                            </div>
                        )}
                        <div className="recursica-transfer-list-actions">
                            <Button
                                variant="outline"
                                size="small"
                                onClick={onTransferToTarget}
                                disabled={isDisabled || sourceSelected.size === 0}
                                icon={ChevronRightIcon ? <ChevronRightIcon /> : undefined}
                                title="Move selected to target"
                            />
                            <Button
                                variant="outline"
                                size="small"
                                onClick={onTransferAllToTarget}
                                disabled={isDisabled || data[0].length === 0}
                                icon={ChevronsRightIcon ? <ChevronsRightIcon /> : undefined}
                                title="Move all to target"
                            />
                        </div>
                    </div>

                    {/* Item list */}
                    {renderItems(filteredSource, sourceSelected, onToggleSourceItem, isDisabled, layer, sourceSearch)}
                </div>

                {/* Target pane */}
                <div className="recursica-transfer-list-pane">
                    {/* Pane header with title and badge count */}
                    <div className="recursica-transfer-list-pane-header">
                        <HeadingTag className="recursica-transfer-list-title" style={headerStyle}>
                            {targetLabel}
                        </HeadingTag>
                        <Badge size="small" layer={layer}>
                            {targetCountText}
                        </Badge>
                    </div>

                    {/* Transfer buttons + search row: [<<] [<] [Search] */}
                    <div className="recursica-transfer-list-toolbar">
                        <div className="recursica-transfer-list-actions">
                            <Button
                                variant="outline"
                                size="small"
                                onClick={onTransferAllToSource}
                                disabled={isDisabled || data[1].length === 0}
                                icon={ChevronsLeftIcon ? <ChevronsLeftIcon /> : undefined}
                                title="Move all to source"
                            />
                            <Button
                                variant="outline"
                                size="small"
                                onClick={onTransferToSource}
                                disabled={isDisabled || targetSelected.size === 0}
                                icon={ChevronLeftIcon ? <ChevronLeftIcon /> : undefined}
                                title="Move selected to source"
                            />
                        </div>
                        {searchable && (
                            <div className="recursica-transfer-list-search">
                                <TextField
                                    placeholder={searchPlaceholder}
                                    value={targetSearch}
                                    onChange={onTargetSearchChange}
                                    state={isDisabled ? 'disabled' : 'default'}
                                    layer={layer}
                                    disableTopBottomMargin
                                    leadingIcon={FilterIcon ? <FilterIcon /> : <span>🔍</span>}
                                />
                            </div>
                        )}
                    </div>

                    {/* Item list */}
                    {renderItems(filteredTarget, targetSelected, onToggleTargetItem, isDisabled, layer, targetSearch)}
                </div>
            </div>
        </div>
    )
}
