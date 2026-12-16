/**
 * Tabs Item Preview
 *
 * Preview for the "Tabs item" theming sub-component. The individual tab's active/inactive
 * appearance (colors, border, text, spacing) is read by the Tabs adapter — so this preview
 * renders the tab in the selected style/orientation across three content shapes (plain text,
 * with an icon, with a badge) so every per-tab property (padding, icon size, element gap,
 * colors, text) is visible while editing. The Style + State dropdowns pick which style/state
 * the property controls edit.
 *
 * Those three groups size each tab to its content, so content alignment has no room to show.
 * A fourth group fills the available width (each tab grows horizontally; the list spans the
 * preview vertically) so left/center/right visibly move the tab's content.
 */

import { useState } from 'react'
import { Tabs } from '../../components/adapters/Tabs'
import { Badge } from '../../components/adapters/Badge'
import { iconNameToReactComponent } from './iconUtils'

interface TabsItemPreviewProps {
    selectedVariants: Record<string, string>
    selectedLayer: string
    componentElevation?: string
}

export default function TabsItemPreview({ selectedVariants, selectedLayer }: TabsItemPreviewProps) {
    const variant = (selectedVariants.style || 'default') as 'default' | 'pills' | 'outline'
    const orientation = (selectedVariants.orientation || 'horizontal') as 'horizontal' | 'vertical'
    const [plain, setPlain] = useState<string | null>('active')
    const [icons, setIcons] = useState<string | null>('active')
    const [badges, setBadges] = useState<string | null>('active')
    const [fill, setFill] = useState<string | null>('active')

    const FireIcon = iconNameToReactComponent('fire')
    const DiamondIcon = iconNameToReactComponent('diamond')

    const tabsProps = { variant, orientation, layer: selectedLayer }

    const gutter = 'var(--recursica_brand_dimensions_gutters_vertical)'

    const fillListStyle = orientation === 'vertical' ? { width: '100%' } : undefined
    const fillTabStyle = orientation === 'horizontal' ? { flex: 1 } : undefined

    return (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: gutter }}>
            {/* Plain text */}
            <Tabs value={plain ?? undefined} onChange={(v) => setPlain(v ?? null)} {...tabsProps}>
                <Tabs.List>
                    <Tabs.Tab value="active">Active tab</Tabs.Tab>
                    <Tabs.Tab value="inactive">Inactive tab</Tabs.Tab>
                </Tabs.List>
            </Tabs>

            {/* With icons */}
            <Tabs value={icons ?? undefined} onChange={(v) => setIcons(v ?? null)} {...tabsProps}>
                <Tabs.List>
                    <Tabs.Tab value="active" leftSection={FireIcon ? <FireIcon size={16} /> : undefined}>Active tab</Tabs.Tab>
                    <Tabs.Tab value="inactive" leftSection={DiamondIcon ? <DiamondIcon size={16} /> : undefined}>Inactive tab</Tabs.Tab>
                </Tabs.List>
            </Tabs>

            {/* With badges */}
            <Tabs value={badges ?? undefined} onChange={(v) => setBadges(v ?? null)} {...tabsProps}>
                <Tabs.List>
                    <Tabs.Tab value="active" rightSection={<Badge variant="primary-color">42</Badge>}>
                        Active tab
                    </Tabs.Tab>
                    <Tabs.Tab value="inactive" rightSection={<Badge variant="primary-color">7</Badge>}>
                        Inactive tab
                    </Tabs.Tab>
                </Tabs.List>
            </Tabs>

            {/* Full width: room for content alignment to show */}
            <Tabs value={fill ?? undefined} onChange={(v) => setFill(v ?? null)} {...tabsProps}>
                <Tabs.List style={fillListStyle}>
                    <Tabs.Tab value="active" style={fillTabStyle}>Active tab</Tabs.Tab>
                    <Tabs.Tab value="inactive" style={fillTabStyle}>Inactive tab</Tabs.Tab>
                </Tabs.List>
            </Tabs>
        </div>
    )
}
