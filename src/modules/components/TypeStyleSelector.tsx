import { readCssVar, readCssVarResolved } from '../../core/css/readCssVar'
import { useCssVarsRevision } from '../../components/hooks/useCssVar'
import { updateCssVar } from '../../core/css/updateCssVar'
import { useVars } from '../vars/VarsContext'
import {
  getJsonPath,
  isDtcgToken,
  isJsonObject,
  objectAt,
  type JsonValue,
} from '../../core/types/json'
import { brandRoot } from '../../core/types/brand'
import { toSentenceCase } from '../toolbar/utils/componentToolbarUtils'
import { Slider } from '../../components/adapters/Slider'
import { Label } from '../../components/adapters/Label'
import { parseBrandCssVar } from '../../core/css/cssVarBuilder'

interface TypeStyleSelectorProps {
  targetCssVar: string
  targetCssVars?: string[]
  label: string
}

interface TypeStyleToken {
  name: string
  label: string
  cssVar: string
  fontSize: number
}

/** Type styles from the theme JSON whose font-size CSS var has been generated, smallest first. */
function readTypeStyleTokens(theme: JsonValue | undefined): TypeStyleToken[] {
  const options: TypeStyleToken[] = []
  const typography = objectAt(brandRoot(theme), 'typography') ?? {}

  // Collect all type styles (body, body-small, button, caption, etc.)
  Object.keys(typography).forEach((styleName) => {
    if (styleName.startsWith('$')) return

    const styleValue = typography[styleName]
    if (isJsonObject(styleValue) && styleValue.$type === 'typography') {
      // Create CSS var reference for this style's font-size
      const cssVar = `--recursica_brand_typography_${styleName}-font-size`
      const cssValue = readCssVar(cssVar)

      // Only add if the CSS var exists (has been generated)
      if (cssValue) {
        // Read the resolved font-size value to get the numeric size
        const resolvedValue = readCssVarResolved(cssVar)
        let fontSize = 0

        if (resolvedValue) {
          // Parse the font-size value (handles px, rem, em, etc.)
          // Extract numeric value and convert to pixels for comparison
          const match = resolvedValue.match(/([\d.]+)(px|rem|em)/)
          if (match) {
            const value = parseFloat(match[1])
            const unit = match[2]

            // Convert to pixels for consistent comparison
            // Assuming 16px base font size for rem/em
            if (unit === 'px') {
              fontSize = value
            } else if (unit === 'rem' || unit === 'em') {
              fontSize = value * 16
            }
          } else {
            // Try to parse as just a number (assumes px)
            const numMatch = resolvedValue.match(/([\d.]+)/)
            if (numMatch) {
              fontSize = parseFloat(numMatch[1])
            }
          }
        }

        options.push({
          name: cssVar,
          label: toSentenceCase(styleName),
          cssVar,
          fontSize,
        })
      }
    }
  })

  // Sort by font-size from smallest to largest
  return options.sort((a, b) => a.fontSize - b.fontSize)
}

/** Extracts the type style name from a CSS var value, falling back to the target's resolved value. */
function extractTypeStyleName(cssVarValue: string, targetCssVar: string): string | null {
  if (!cssVarValue) return null

  // Check if it's a brace reference: {brand.typography.caption}
  const braceMatch = cssVarValue.match(/\{brand\.typography\.([^}]+)\}/)
  if (braceMatch) {
    return braceMatch[1].toLowerCase()
  }

  // Check if it's a typography CSS var reference using central parser
  const brandParsed = parseBrandCssVar(cssVarValue)
  if (brandParsed && brandParsed.type === 'typography') {
    return brandParsed.style.toLowerCase()
  }

  // Check if it resolves to a typography reference
  const resolved = readCssVarResolved(targetCssVar)
  if (resolved) {
    const resolvedBraceMatch = resolved.match(/\{brand\.typography\.([^}]+)\}/)
    if (resolvedBraceMatch) {
      return resolvedBraceMatch[1].toLowerCase()
    }
    const resolvedParsed = parseBrandCssVar(resolved)
    if (resolvedParsed && resolvedParsed.type === 'typography') {
      return resolvedParsed.style.toLowerCase()
    }
  }

  return null
}

function findTokenForStyle(
  typeStyleTokens: TypeStyleToken[],
  styleName: string,
): TypeStyleToken | undefined {
  return typeStyleTokens.find((t) => {
    const tokenParsed = parseBrandCssVar(t.name)
    const tokenStyleName =
      tokenParsed && tokenParsed.type === 'typography' ? tokenParsed.style : null
    return tokenStyleName === styleName
  })
}

/** The type style token the target CSS var currently points at. */
function readSelectedToken(
  targetCssVar: string,
  theme: JsonValue | undefined,
  typeStyleTokens: TypeStyleToken[],
): string | undefined {
  // Try reading the CSS var (may be null if reset)
  const currentValue = readCssVar(targetCssVar)

  // If no value, try reading the resolved value (falls back to computed/default)
  const resolvedValue = currentValue || readCssVarResolved(targetCssVar)
  const bodyCssVar = typeStyleTokens.find((t) => t.label === 'Body')?.name

  if (!resolvedValue) {
    // If still no value, try to get default from recursica_ui-kit.json
    // Extract prop name from CSS var (e.g., "label-font" from "--recursica_ui-kit_components_label_properties_label_font")
    const propMatch = targetCssVar.match(/components-label-properties-([^-]+)/)
    if (propMatch) {
      const propName = propMatch[1]
      const uikitRoot = objectAt(theme, 'ui-kit') ?? objectAt(theme)
      const propValue = getJsonPath(uikitRoot, ['components', 'label', 'properties', propName])

      if (
        isDtcgToken(propValue) &&
        propValue.$type === 'typography' &&
        typeof propValue.$value === 'string' &&
        propValue.$value
      ) {
        // Extract typography style name from default value (e.g., "{brand.typography.caption}" -> "body-small")
        const defaultStyleName = extractTypeStyleName(propValue.$value, targetCssVar)
        const matchingToken = defaultStyleName
          ? findTokenForStyle(typeStyleTokens, defaultStyleName)
          : undefined
        if (matchingToken) return matchingToken.name
      }
    }

    // Default to 'body' if not set
    return bodyCssVar
  }

  // Extract type style name from current value; default to 'body' if it cannot be matched
  const styleName = extractTypeStyleName(resolvedValue, targetCssVar)
  return styleName ? findTokenForStyle(typeStyleTokens, styleName)?.name : bodyCssVar
}

export default function TypeStyleSelector({
  targetCssVar,
  targetCssVars = [],
  label,
}: TypeStyleSelectorProps) {
  const { theme } = useVars()
  // Re-render whenever CSS vars change; the selection below is read straight from them
  useCssVarsRevision()

  const typeStyleTokens = readTypeStyleTokens(theme)
  const selectedToken = readSelectedToken(targetCssVar, theme, typeStyleTokens)

  const handleTokenChange = (tokenName: string) => {
    // Update all CSS vars with the typography font-size CSS variable reference
    // tokenName is already a CSS variable name like --recursica_brand_typography_body-font-size
    // We set the target CSS vars to reference this typography font-size CSS var
    const allCssVars = [targetCssVar, ...targetCssVars]
    allCssVars.forEach((cssVar) => {
      if (cssVar && tokenName) {
        // Set to valid CSS var() reference, not a brace reference
        // Brace references are only for JSON configuration, not runtime CSS variables
        updateCssVar(cssVar, `var(${tokenName})`)
      }
    })
  }

  const tokens = typeStyleTokens.map((t, index) => ({ name: t.name, label: t.label, index }))

  const getValueLabel = (value: number) => {
    const token = tokens[Math.round(value)]
    const typeStyle = typeStyleTokens.find((t) => t.name === token?.name)
    return typeStyle?.label || token?.label || token?.name || String(value)
  }

  if (typeStyleTokens.length === 0) {
    return (
      <div style={{ padding: '12px', fontSize: 12, opacity: 0.7 }}>No type styles available</div>
    )
  }

  const currentIdx = tokens.findIndex((t) => t.name === selectedToken) || 0
  const minToken = tokens[0]
  const maxToken = tokens[tokens.length - 1]

  return (
    <Slider
      value={currentIdx}
      onChange={(val) => {
        const idx = typeof val === 'number' ? val : val[0]
        const token = tokens[Math.round(idx)]
        if (token) {
          handleTokenChange(token.name)
        }
      }}
      min={0}
      max={tokens.length - 1}
      step={1}
      layer="layer-3"
      layout="stacked"
      showInput={false}
      showValueLabel={true}
      valueLabel={getValueLabel}
      minLabel={minToken?.label || 'Body'}
      maxLabel={maxToken?.label || 'Heading'}
      label={
        <Label layer="layer-3" layout="stacked">
          {label}
        </Label>
      }
    />
  )
}
