import { useState, useEffect, useRef } from 'react'
import { Link } from '../../../components/adapters/Link'

import { ColorCell } from './ColorCell'
import { toTitleCase } from './colorUtils'
import { useThemeMode } from '../../theme/ThemeModeContext'
import type { JsonLike } from '../../../core/resolvers/tokens'
import { TextField } from '../../../components/adapters/TextField'

import { Button } from '../../../components/adapters/Button'
import { TrashIcon } from '@phosphor-icons/react'
import { genericLayerText } from '../../../core/css/cssVarBuilder'

export type ColorScaleProps = {
  family: string
  levels: Array<{ level: string; entry: { name: string; value: string | number } }>
  levelOrder: string[]
  values: Record<string, string | number>
  familyNames: Record<string, string>
  hoveredSwatch: string | null
  openPicker: { tokenName: string; anchorElement: HTMLElement } | null
  setHoveredSwatch: (tokenName: string | null) => void
  setOpenPicker: (picker: { tokenName: string; anchorElement: HTMLElement } | null) => void
  onNameFromHex: (family: string, hex: string) => void
  onChange: (tokenName: string, hex: string, cascadeDown: boolean, cascadeUp: boolean) => void
  onFamilyNameChange: (family: string, newName: string) => void
  onDeleteFamily: (family: string) => void
  usageLocations: Array<{ label: string; url: string; targetMode?: 'Light' | 'Dark' }>
  isLastColorScale: boolean
  tokens?: JsonLike
}

export function ColorScale({
  family,
  levels,
  levelOrder,
  values,
  familyNames,
  hoveredSwatch,
  openPicker,
  setHoveredSwatch,
  setOpenPicker,
  onNameFromHex,
  onChange,
  onFamilyNameChange,
  onDeleteFamily,
  usageLocations,
  isLastColorScale,
  tokens,
}: ColorScaleProps) {
  const { mode } = useThemeMode()

  const level500 = levels.find((l) => l.level === '500')
  const borderColor = level500 ? values[level500.entry.name] || level500.entry.value : 'transparent'

  const displayFamilyName = toTitleCase(familyNames[family] ?? family)
  const isUsedInPalettes = usageLocations.length > 0
  const isDeleteDisabled = isUsedInPalettes || isLastColorScale

  // Local state for input value (for immediate UI feedback)
  const [localName, setLocalName] = useState(displayFamilyName)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sync local state when displayFamilyName changes externally
  const [prevDisplayFamilyName, setPrevDisplayFamilyName] = useState(displayFamilyName)
  if (displayFamilyName !== prevDisplayFamilyName) {
    setPrevDisplayFamilyName(displayFamilyName)
    setLocalName(displayFamilyName)
  }

  useEffect(() => {
    // Clear any pending debounce timer when name changes externally (e.g., from "name this color" button)
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
  }, [displayFamilyName])

  // Debounced handler for name changes
  const handleNameChange = (newValue: string) => {
    // Value is already filtered in onChange - keep raw value in localName for typing
    // Don't apply toTitleCase while typing, only on blur/debounce
    setLocalName(newValue)

    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    // Set new timer to debounce the actual change
    debounceTimerRef.current = setTimeout(() => {
      const v = toTitleCase(newValue)
      onFamilyNameChange(family, v)
    }, 1000) // 1000ms debounce
  }

  // Handle blur - apply immediately
  const handleBlur = () => {
    // Clear any pending debounced call
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    // Apply the change immediately on blur - filter to alphanumeric and spaces, then title case
    const filtered = localName.replace(/[^a-zA-Z0-9\s]/g, '')
    const v = toTitleCase(filtered)
    setLocalName(v) // Update local state with title-cased value
    onFamilyNameChange(family, v)
  }

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      <div style={{ marginBottom: 'var(--recursica_brand_dimensions_gutters_vertical)' }}>
        <TextField
          value={localName}
          onChange={(e) => {
            // Filter input to only allow alphanumeric and spaces
            const filtered = e.currentTarget.value.replace(/[^a-zA-Z0-9\s]/g, '')
            handleNameChange(filtered)
          }}
          onBlur={handleBlur}
          onKeyDown={(e) => {
            // Apply immediately on Enter
            if (e.key === 'Enter') {
              e.currentTarget.blur()
            }
          }}
          layer="layer-1"
          minWidth={0}
          style={{
            fontSize: 'var(--recursica_brand_typography_caption-font-size)',
            width: '100%',
          }}
        />
      </div>
      <div
        style={{
          border: `1px solid ${borderColor}`,
          borderRadius: 'var(--recursica_brand_dimensions_border-radii_lg)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
        }}
      >
        {levelOrder.map((level, index) => {
          const match = levels.find((l) => l.level === level)
          const entry = match?.entry
          const isGrayFamily = family === 'gray'
          const isEdgeLevel = level === '1000' || level === '000'
          const tokenName =
            entry?.name || (isEdgeLevel && !isGrayFamily ? undefined : `color/${family}/${level}`)
          const current = tokenName ? String(values[tokenName] ?? (entry ? entry.value : '')) : ''
          const isHovered = hoveredSwatch === tokenName
          const isActive = !!openPicker && openPicker.tokenName === tokenName

          return (
            <ColorCell
              key={`${family}-${level}`}
              tokenName={tokenName}
              currentHex={current}
              level={level}
              family={family}
              isHovered={isHovered}
              isActive={isActive}
              onMouseEnter={() => tokenName && setHoveredSwatch(tokenName)}
              onMouseLeave={() => {
                if (hoveredSwatch === tokenName) setHoveredSwatch(null)
              }}
              onClick={(ev) => {
                if (!tokenName) return
                setOpenPicker({ tokenName, anchorElement: ev.currentTarget as HTMLDivElement })
              }}
              onChange={(hex, cascadeDown, cascadeUp) => {
                if (tokenName) onChange(tokenName, hex, cascadeDown, cascadeUp)
              }}
              onNameFromHex={onNameFromHex}
              displayFamilyName={displayFamilyName}
              openPicker={openPicker}
              setOpenPicker={setOpenPicker}
              tokens={tokens}
              isFirst={index === 0}
              isLast={index === levelOrder.length - 1}
            />
          )
        })}
      </div>
      <div
        style={{
          marginTop: 'var(--recursica_brand_dimensions_gutters_vertical)',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Button
          onClick={() => {
            if (!isDeleteDisabled) {
              onDeleteFamily(family)
            }
          }}
          disabled={isDeleteDisabled}
          title={
            isDeleteDisabled
              ? isUsedInPalettes
                ? 'Cannot delete: color scale is used in a palette'
                : 'Cannot delete: this is the last color scale'
              : 'Delete color scale'
          }
          variant="outline"
          size="small"
          layer="layer-1"
          icon={<TrashIcon size={16} />}
        />
      </div>
      {isUsedInPalettes && (
        <div
          style={{
            marginTop: 'var(--recursica_brand_dimensions_gutters_vertical)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 2,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--recursica_brand_typography_body-font-family)',
              fontSize: 'var(--recursica_brand_typography_body-font-size)',
              fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
              letterSpacing: 'var(--recursica_brand_typography_body-font-letter-spacing)',
              lineHeight: 'var(--recursica_brand_typography_body-line-height)',
              color: `var(${genericLayerText(0, 'color')})`,
              opacity: `var(${genericLayerText(0, 'low-emphasis')})`,
            }}
          >
            Used in:
          </span>
          {usageLocations.map((loc) => {
            const targetMode = loc.targetMode?.toLowerCase() as 'light' | 'dark' | undefined
            const href =
              targetMode && targetMode !== mode ? `${loc.url}?mode=${targetMode}` : loc.url
            return (
              <Link key={`${loc.label}|${href}`} href={href} layer="layer-0">
                {loc.label}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
