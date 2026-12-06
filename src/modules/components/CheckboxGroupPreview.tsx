import React, { useState } from 'react'
import { CheckboxGroup } from '../../components/adapters/CheckboxGroup'
import { CheckboxItem } from '../../components/adapters/CheckboxItem'
import { getGlobalCssVar } from '../../components/utils/cssVarNames'
import { useThemeMode } from '../theme/ThemeModeContext'
import { h2Style } from './typographyStyles'


interface CheckboxGroupPreviewProps {
    selectedVariants: Record<string, string>
    selectedLayer: string
    componentElevation?: string
}

export default function CheckboxGroupPreview({
    selectedVariants,
    selectedLayer,
    componentElevation,
}: CheckboxGroupPreviewProps) {
    const { mode } = useThemeMode()

    // Get form vertical gutter CSS variable
    const formVerticalGutterVar = getGlobalCssVar('form', 'properties', 'vertical-item-gap', mode)

    // Show both layouts
    const layoutsToShow: string[] = selectedVariants.layout
    ? [selectedVariants.layout]
    : ['stacked']

    const verticalGutter = 'var(--recursica_brand_dimensions_gutters_vertical)'

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: verticalGutter,
            width: '100%',
            alignItems: 'flex-start'
        }}>
            {layoutsToShow.map((layoutVariant) => (
                <CheckboxGroupSection
                    key={layoutVariant}
                    layout={layoutVariant}
                    selectedLayer={selectedLayer}
                    formVerticalGutterVar={formVerticalGutterVar}
                    h2Style={h2Style}
                />
            ))}
        </div>
    )
}

function CheckboxGroupSection({
    layout,
    selectedLayer,
    formVerticalGutterVar,
    h2Style,
}: {
    layout: string  // accepts custom layout variant names
    selectedLayer: string
    formVerticalGutterVar: string
    h2Style: React.CSSProperties
}) {
    const [values, setValues] = useState<string[]>(['runic-tongs'])

    return (
        <div style={{ width: '100%', maxWidth: '480px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: `var(${formVerticalGutterVar})`, width: '100%' }}>
                <CheckboxGroup
                    label="Forge Equipment"
                    layout={layout}
                    layer={selectedLayer as any}
                    orientation="vertical"
                    value={values}
                    onChange={setValues}
                >
                    <CheckboxItem label="Obsidian Hammer" value="obsidian-hammer" layer={selectedLayer as any} />
                    <CheckboxItem label="Runic Tongs" value="runic-tongs" layer={selectedLayer as any} />
                    <CheckboxItem label="Dragon Bellows" value="dragon-bellows" layer={selectedLayer as any} />
                </CheckboxGroup>
            </div>
        </div>
    )
}
