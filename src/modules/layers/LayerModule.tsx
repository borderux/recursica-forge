import { useVars } from '../vars/VarsContext'
import { readOverrides } from '../theme/tokenOverrides'
import { useEffect, useState, useMemo } from 'react'
import { readCssVar } from '../../core/css/readCssVar'
import { useThemeMode } from '../theme/ThemeModeContext'
import {
  parseTokenReference,
  resolveTokenReferenceToValue,
  type TokenReferenceContext,
} from '../../core/utils/tokenReferenceParser'
import { buildTokenIndex } from '../../core/resolvers/tokens'
import { RadioButtonItem } from '../../components/adapters/RadioButtonItem'

type LayerModuleProps = {
  level?: number | string
  title?: string
  className?: string
  children?: any
  onSelect?: () => void
  isSelected?: boolean
}

export default function LayerModule({
  level,
  title,
  className,
  children,
  onSelect,
  isSelected,
}: LayerModuleProps) {
  const { tokens, theme } = useVars()
  const { mode } = useThemeMode()
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const handler = () => setVersion((v) => v + 1)
    try {
      window.addEventListener('tokenOverridesChanged', handler as any)
      window.addEventListener('paletteReset', handler as any)
      window.addEventListener('paletteVarsChanged', handler as any)
    } catch {}
    return () => {
      try {
        window.removeEventListener('tokenOverridesChanged', handler as any)
        window.removeEventListener('paletteReset', handler as any)
        window.removeEventListener('paletteVarsChanged', handler as any)
      } catch {}
    }
  }, [])
  const layerId = level != null ? String(level) : '0'
  const brandPropBase = `--recursica_brand_layer_${layerId}_properties_`
  const brandTextBase = `--recursica_brand_layer_${layerId}_elements_text-`
  const brandInterBase = `--recursica_brand_layer_${layerId}_elements_interactive-`
  const includeBorder = !(layerId === '0')
  const paletteBackground = null

  const getTokenValue = (name: string): any => {
    try {
      const t: any = (tokens as any)?.tokens || {}
      const parts = name.split('/')
      if (parts[0] === 'colors' && parts[1] && parts[2])
        return t?.colors?.[parts[1]]?.[parts[2]]?.$value
      if (parts[0] === 'opacity' && parts[1]) return t?.opacity?.[parts[1]]?.$value
      if (parts[0] === 'size' && parts[1]) return t?.size?.[parts[1]]?.$value
    } catch {}
    return undefined
  }
  const resolveBraceRef = (input: any, depth = 0): any => {
    if (depth > 8) return undefined
    if (input == null) return undefined
    if (typeof input === 'number') return input
    if (typeof input === 'object')
      return resolveBraceRef((input as any).$value ?? (input as any).value ?? input, depth + 1)
    const s = String(input).trim()
    if (!s) return undefined
    if (s.startsWith('{') && s.endsWith('}')) {
      const context: TokenReferenceContext = {
        currentMode: 'light',
        tokenIndex: buildTokenIndex(tokens),
        theme,
      }
      const parsed = parseTokenReference(s, context)
      if (parsed && parsed.type === 'token') {
        const path = parsed.path.join('/')
        return resolveBraceRef(getTokenValue(path), depth + 1)
      }
      if (parsed && parsed.type === 'brand') {
        const resolved = resolveTokenReferenceToValue(s, context)
        return resolveBraceRef(resolved, depth + 1)
      }
      return undefined
    }
    return s
  }
  // Read elevation from CSS variable first (for real-time updates), then fallback to theme JSON
  const elevationCssVar = `--recursica_brand_layer_${layerId}_properties_elevation`
  const [elevationFromCssVar, setElevationFromCssVar] = useState<string | null>(() => {
    const value = readCssVar(elevationCssVar)
    if (value && /^elevation-\d+$/.test(value.trim())) {
      return value.trim()
    }
    return null
  })

  // Listen for CSS variable updates
  useEffect(() => {
    const handleCssVarUpdate = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (!detail?.cssVars || detail.cssVars.includes(elevationCssVar)) {
        const value = readCssVar(elevationCssVar)
        if (value && /^elevation-\d+$/.test(value.trim())) {
          setElevationFromCssVar(value.trim())
        } else {
          setElevationFromCssVar(null)
        }
      }
    }

    window.addEventListener('cssVarsUpdated', handleCssVarUpdate)

    // Also watch for direct style changes
    const observer = new MutationObserver(() => {
      const value = readCssVar(elevationCssVar)
      if (value && /^elevation-\d+$/.test(value.trim())) {
        setElevationFromCssVar(value.trim())
      } else {
        setElevationFromCssVar(null)
      }
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
    })

    return () => {
      window.removeEventListener('cssVarsUpdated', handleCssVarUpdate)
      observer.disconnect()
    }
  }, [elevationCssVar])

  const elevationLevel = useMemo(() => {
    // First check CSS variable (for real-time updates)
    if (elevationFromCssVar) {
      const match = elevationFromCssVar.match(/elevation-(\d+)/)
      if (match) return match[1]
    }

    // Fallback to theme JSON
    try {
      const root: any = (theme as any)?.brand ? (theme as any).brand : theme
      // Support both old structure (brand.light.layer) and new structure (brand.modes.light.layers)
      const modes = root?.modes || root

      // For regular layers
      const layerSpec: any =
        modes?.[mode]?.layers?.[`layer-${layerId}`] ||
        modes?.[mode]?.layer?.[`layer-${layerId}`] ||
        root?.[mode]?.layers?.[`layer-${layerId}`] ||
        root?.[mode]?.layer?.[`layer-${layerId}`] ||
        {}
      const v: any = layerSpec?.properties?.elevation?.$value
      if (typeof v === 'string') {
        // Match both old format (brand.light.elevations.elevation-X) and new format (brand.modes.light.elevations.elevation-X)
        const m = v.match(/elevations?\.(elevation-(\d+))/i)
        if (m) return m[2]
        // Also check for direct elevation name format
        if (/^elevation-\d+$/.test(v.trim())) {
          const match = v.trim().match(/elevation-(\d+)/)
          if (match) return match[1]
        }
      }
    } catch {}
    return String(layerId)
  }, [theme, layerId, mode, elevationFromCssVar])
  const cssVarBoxShadow = `var(--recursica_brand_elevations_elevation-${elevationLevel}_x-axis, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_y-axis, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_blur, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_spread, 0px) var(--recursica_brand_elevations_elevation-${elevationLevel}_shadow-color, var(--recursica_tokens_colors_scale-02_1000))`

  type Style = React.CSSProperties
  const pxOrUndefined = (value?: string) => {
    if (!value) return undefined
    if (/px$|em$|rem$|%$/.test(value)) return value
    if (!Number.isNaN(Number(value))) return `${value}px`
    return value
  }
  // --- Contrast helpers pulled from contrastUtil ---
  // Parse selected surface binding from theme (e.g., {brand.light.palettes.palette-1.500.color.tone})
  // Surface binding helpers no longer used; layer vars already carry accessible choices
  type ThemeRecord = { name: string; mode?: string; value?: any }
  const getThemeEntry = (
    prefix: string,
    prop: 'size' | 'font-family' | 'letter-spacing' | 'weight' | 'weight-normal' | 'line-height',
  ): ThemeRecord | undefined => {
    const map: Record<string, string> = {
      'subtitle-1': 'subtitle',
      'subtitle-2': 'subtitle-small',
      'body-1': 'body',
      'body-2': 'body-small',
    }
    const key = `[modes][Light][font/${map[prefix] || prefix}/${prop}]`
    const rec: any = (theme as any).RecursicaBrand
    return rec ? (rec[key] as ThemeRecord | undefined) : undefined
  }
  const resolveThemeValue = (
    ref: any,
    overrides: Record<string, any>,
  ): string | number | undefined => {
    if (ref == null) return undefined
    if (typeof ref === 'string' || typeof ref === 'number') return ref
    if (typeof ref === 'object') {
      const coll = (ref as any).collection
      const name = (ref as any).name
      if (coll === 'Tokens') {
        if (Object.prototype.hasOwnProperty.call(overrides, name)) return overrides[name]
        const entry = Object.values(tokens as Record<string, any>).find(
          (e: any) => e && e.name === name,
        )
        return entry ? (entry as any).value : undefined
      }
      if (coll === 'Theme') {
        const rec: any = (theme as any).RecursicaBrand
        const entry = rec ? (rec[name] as ThemeRecord | undefined) : undefined
        if (!entry) return undefined
        return resolveThemeValue(entry.value, overrides)
      }
    }
    return undefined
  }
  const buildTypeStyle = (prefix: string): Style => {
    const overrides = readOverrides() as Record<string, any>
    const familyRec = getThemeEntry(prefix, 'font-family')
    const sizeRec = getThemeEntry(prefix, 'size')
    const spacingRec = getThemeEntry(prefix, 'letter-spacing')
    const weightRec = getThemeEntry(prefix, 'weight') || getThemeEntry(prefix, 'weight-normal')
    const base: any = {
      fontFamily: (() => {
        const v = resolveThemeValue(familyRec?.value, overrides)
        return typeof v === 'string' && v
          ? v
          : readCssVar(`--recursica_brand_typography_${prefix}-font-family`) || undefined
      })(),
      fontSize: (() => {
        const v = resolveThemeValue(sizeRec?.value, overrides)
        return typeof v === 'number' || typeof v === 'string'
          ? pxOrUndefined(String(v))
          : pxOrUndefined(readCssVar(`--recursica_brand_typography_${prefix}-font-size`))
      })(),
      fontWeight: (() => {
        const v = resolveThemeValue(weightRec?.value, overrides)
        return typeof v === 'number' || typeof v === 'string'
          ? (v as any)
          : ((readCssVar(`--recursica_brand_typography_${prefix}-font-weight`) || 400) as any)
      })(),
      letterSpacing: (() => {
        const v = resolveThemeValue(spacingRec?.value, overrides)
        if (typeof v === 'number') return `${v}em`
        if (typeof v === 'string') return v
        return readCssVar(`--recursica_brand_typography_${prefix}-font-letter-spacing`)
      })(),
      lineHeight: (() => {
        const rec = getThemeEntry(prefix, 'line-height')
        const v = resolveThemeValue(rec?.value, overrides)
        return typeof v === 'number' || typeof v === 'string'
          ? (v as any)
          : (readCssVar(`--recursica_brand_typography_${prefix}-line-height`) as any)
      })(),
      margin: '0 0 12px 0',
    }
    try {
      const raw = localStorage.getItem('recursica_type_token_choices')
      if (raw) {
        const choices = JSON.parse(raw || '{}') || {}
        const c = choices[prefix]
        if (c) {
          if (c.family) base.fontFamily = c.family
          if (c.size) {
            const entry = Object.values(tokens as Record<string, any>).find(
              (e: any) => e && e.name === `font/size/${c.size}`,
            )
            const val = entry ? (entry as any).value : undefined
            if (val != null) base.fontSize = pxOrUndefined(String(val))
          }
          if (c.weight) {
            const entry = Object.values(tokens as Record<string, any>).find(
              (e: any) => e && e.name === `font/weight/${c.weight}`,
            )
            const val = entry ? (entry as any).value : undefined
            if (val != null) base.fontWeight = val as any
          }
          if (c.spacing) {
            const entry = Object.values(tokens as Record<string, any>).find(
              (e: any) => e && e.name === `font/letter-spacing/${c.spacing}`,
            )
            const val = entry ? (entry as any).value : undefined
            if (val != null) base.letterSpacing = typeof val === 'number' ? `${val}em` : val
          }
        }
      }
    } catch {}
    return base
  }
  const headingStyle = buildTypeStyle('h3')
  const bodyStyle = buildTypeStyle('body-1')

  // Force style object recreation on each render to ensure CSS variables update
  const containerStyle = useMemo(
    () => ({
      backgroundColor: paletteBackground ?? `var(${brandPropBase}surface)`,
      color: `var(${brandTextBase}color)`,
      padding: `var(${brandPropBase}padding)`,
      border: includeBorder
        ? `var(${brandPropBase}border-size) solid var(${brandPropBase}border-color)`
        : undefined,
      borderRadius: includeBorder ? `var(${brandPropBase}border-radius)` : undefined,
      cursor: onSelect ? ('pointer' as const) : undefined,
      boxShadow: cssVarBoxShadow,
    }),
    [
      paletteBackground,
      brandPropBase,
      brandTextBase,
      includeBorder,
      onSelect,
      cssVarBoxShadow,
      version,
      mode,
      elevationFromCssVar,
    ],
  )

  return (
    <div
      className={className ? `layer-container ${className}` : 'layer-container'}
      style={containerStyle}
      onClick={(e) => {
        if (onSelect) {
          e.stopPropagation()
          onSelect()
        }
      }}
      {...(layerId !== '0' ? { 'data-recursica-layer': layerId } : {})}
    >
      <div className="layer-content">
        <div className="layer-text-samples">
          {onSelect ? (
            <div
              style={{ marginBottom: 'var(--recursica_brand_dimensions_gutters_vertical)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <RadioButtonItem
                checked={!!isSelected}
                onChange={() => onSelect?.()}
                label={title || `Layer ${layerId}`}
              />
            </div>
          ) : title ? (
            <h3 style={{ ...(headingStyle as any), fontWeight: 700 }}>{title}</h3>
          ) : null}
          {
            <>
              <p
                style={{
                  ...(bodyStyle as any),
                  color: `var(${brandTextBase}color)` as any,
                  opacity: `var(${brandTextBase}high-emphasis)` as any,
                }}
              >
                High Emphasis Text / Icon
              </p>
              <p
                style={{
                  ...(bodyStyle as any),
                  color: `var(${brandTextBase}color)` as any,
                  opacity: `var(${brandTextBase}low-emphasis)` as any,
                }}
              >
                Low Emphasis Text / Icon
              </p>
              <p
                style={{
                  ...(bodyStyle as any),
                  color: `var(${brandInterBase}color)` as any,
                  opacity: `var(${brandInterBase}high-emphasis)` as any,
                }}
              >
                Interactive (Link / Button)
              </p>
              <p
                style={{
                  ...(bodyStyle as any),
                  color: `var(${brandInterBase}color)` as any,
                  opacity: `var(--recursica_brand_states_disabled)` as any,
                }}
              >
                Disabled Interactive
              </p>
              <p
                style={{
                  color: `var(${brandTextBase}alert)` as any,
                  opacity: `var(${brandTextBase}high-emphasis)` as any,
                }}
              >
                Alert
              </p>
              <p
                style={{
                  color: `var(${brandTextBase}warning)` as any,
                  opacity: `var(${brandTextBase}high-emphasis)` as any,
                }}
              >
                Warning
              </p>
              <p
                style={{
                  color: `var(${brandTextBase}success)` as any,
                  opacity: `var(${brandTextBase}high-emphasis)` as any,
                }}
              >
                Success
              </p>
            </>
          }
        </div>
        {children ? <div style={{ display: 'grid', gap: 12 }}>{children}</div> : null}
      </div>
    </div>
  )
}
