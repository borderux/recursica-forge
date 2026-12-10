import { useState, useMemo } from 'react'
import { useThemeMode } from '../../theme/ThemeModeContext'
import { Button } from '../../../components/adapters/Button'
import { Checkbox } from '../../../components/adapters/Checkbox'
import { TextField } from '../../../components/adapters/TextField'
import { Dropdown } from '../../../components/adapters/Dropdown'
import { iconNameToReactComponent } from '../../components/iconUtils'
import {
  ensureFontLoaded,
  getActualFontFamilyName,
  getCachedFontFamilyName,
  sanitizeGoogleFontsUrl,
} from '../../type/fontUtils'
import { Modal } from '../../../components/adapters/Modal'
import { genericLayerProperty, genericLayerText } from '../../../core/css/cssVarBuilder'

export type GoogleFontsModalProps = {
  open: boolean
  onClose: () => void
  onAccept: (
    fontName: string,
    url?: string,
    variants?: Array<{ weight: string; style: string }>,
    sequence?: string,
    category?: 'serif' | 'sans-serif' | 'monospace',
  ) => void | Promise<void>
  existingFonts?: string[] // Array of existing font family names to prevent duplicates
  availableSequences?: string[] // Available sequence positions (e.g., ['primary', 'secondary', 'tertiary'])
  currentSequence?: string // Current sequence position if editing
}

type Tab = 'google' | 'custom'

export function GoogleFontsModal({
  open,
  onClose,
  onAccept,
  existingFonts = [],
  availableSequences = [
    'primary',
    'secondary',
    'tertiary',
    'quaternary',
    'quinary',
    'senary',
    'septenary',
    'octonary',
  ],
  currentSequence,
}: GoogleFontsModalProps) {
  const { mode } = useThemeMode()
  const [activeTab, setActiveTab] = useState<Tab>('google')
  const [googleFontsUrl, setGoogleFontsUrl] = useState('')
  const [customFontName, setCustomFontName] = useState('')
  const [customFontFallback, setCustomFontFallback] = useState<'serif' | 'sans-serif'>('sans-serif')

  // Default to last position (new position) if no currentSequence is provided
  const defaultSequence =
    currentSequence || availableSequences[availableSequences.length - 1] || availableSequences[0]
  const [selectedSequence, setSelectedSequence] = useState<string>(defaultSequence)

  // Update selectedSequence when modal opens or the default sequence changes
  const [prevOpen, setPrevOpen] = useState(open)
  const [prevDefaultSequence, setPrevDefaultSequence] = useState(defaultSequence)
  if (open !== prevOpen || defaultSequence !== prevDefaultSequence) {
    setPrevOpen(open)
    setPrevDefaultSequence(defaultSequence)
    if (open) setSelectedSequence(defaultSequence)
  }
  const [availableFonts, setAvailableFonts] = useState<string[]>([])
  const [selectedFontIndex, setSelectedFontIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>('')

  // Weight+style combination selection
  // All 18 combinations: 9 weights × 2 styles
  const weights = useMemo(() => [100, 200, 300, 400, 500, 600, 700, 800, 900], [])
  const styles = useMemo(() => ['normal', 'italic'], [])
  const allWeightStyleCombos = useMemo(() => {
    const combos: Array<{ weight: number; style: string; id: string }> = []
    weights.forEach((weight) => {
      styles.forEach((style) => {
        combos.push({ weight, style, id: `${weight}-${style}` })
      })
    })
    return combos
  }, [weights, styles])
  const [selectedCombos, setSelectedCombos] = useState<Set<string>>(new Set())

  // Calculate "All" checkbox state: checked if all selected, indeterminate if some selected
  const allCheckboxState = useMemo(() => {
    const selectedCount = selectedCombos.size
    const totalCount = allWeightStyleCombos.length
    if (selectedCount === 0) return { checked: false, indeterminate: false }
    if (selectedCount === totalCount) return { checked: true, indeterminate: false }
    return { checked: false, indeterminate: true }
  }, [selectedCombos.size, allWeightStyleCombos.length])
  const layer2Base = `--recursica_brand_layer_2_properties`
  const layer3Base = `--recursica_brand_layer_3_properties`

  // Initialize selectedCombos when modal opens or tab changes
  const [prevCombosOpen, setPrevCombosOpen] = useState(open)
  const [prevActiveTab, setPrevActiveTab] = useState(activeTab)
  if (open !== prevCombosOpen || activeTab !== prevActiveTab) {
    setPrevCombosOpen(open)
    setPrevActiveTab(activeTab)
    if (open && activeTab === 'custom' && selectedCombos.size === 0) {
      // Select all combinations by default for custom tab
      setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
    }
  }

  // Extract font family names from Google Fonts URL
  const extractFontNamesFromGoogleUrl = (url: string): string[] => {
    try {
      const urlObj = new URL(url)
      // Get all 'family' parameters (URL can have multiple)
      const familyParams = urlObj.searchParams.getAll('family')
      if (familyParams.length === 0) return []

      const fontNames: string[] = []
      for (const familyParam of familyParams) {
        // Extract font name (before : or &)
        // Examples: "Lexend:wght@100..900" -> "Lexend", "Rubik+Storm" -> "Rubik Storm"
        const fontName = familyParam.split(':')[0].split('&')[0]
        // Decode and replace + with spaces
        const decoded = decodeURIComponent(fontName).replace(/\+/g, ' ')
        if (decoded && !fontNames.includes(decoded)) {
          fontNames.push(decoded)
        }
      }
      return fontNames
    } catch {
      return []
    }
  }

  // Parse weights and styles from Google Fonts URL for a specific font
  const parseWeightsAndStyles = (
    url: string,
    fontName: string,
  ): { weights: number[]; styles: string[] } => {
    try {
      const urlObj = new URL(url)
      const familyParams = urlObj.searchParams.getAll('family')

      // Find the family param that matches this font
      const fontParam = familyParams.find((param) => {
        const name = param.split(':')[0].split('&')[0]
        const decoded = decodeURIComponent(name).replace(/\+/g, ' ')
        return decoded.toLowerCase() === fontName.toLowerCase()
      })

      if (!fontParam) {
        // If no specific param found, try to parse from first param
        if (familyParams.length > 0) {
          return parseWeightsAndStylesFromParam(familyParams[0])
        }
        return { weights: [], styles: [] }
      }

      return parseWeightsAndStylesFromParam(fontParam)
    } catch {
      return { weights: [], styles: [] }
    }
  }

  // Parse weights and styles from a family parameter string
  // Always return all standard weights (100-900) and both styles (normal, italic)
  // This gives users all 18 options to choose from
  const parseWeightsAndStylesFromParam = (
    param: string,
  ): { weights: number[]; styles: string[] } => {
    // Always return all standard weights
    const weights = [100, 200, 300, 400, 500, 600, 700, 800, 900]

    // Always return both styles
    const styles = ['normal', 'italic']

    return { weights, styles }
  }

  // Build Google Fonts URL with selected weights and styles
  // Google Fonts CSS2 API requires combined axis tuples when using multiple axes
  // Format: family=Font+Name:ital,wght@0,100;0,200;...;1,100;1,200;...
  // Or for weight only: family=Font+Name:wght@100;200;...
  const buildFontUrl = (
    baseUrl: string,
    fontName: string,
    weights: number[],
    styles: string[],
  ): string => {
    try {
      const urlObj = new URL(sanitizeGoogleFontsUrl(baseUrl))

      // Replace spaces with + for the font name (Google Fonts format)
      const fontNameWithPlus = fontName.replace(/\s+/g, '+')
      let familyParam = fontNameWithPlus

      const hasItalic = styles.includes('italic')
      const hasNormal = styles.includes('normal') || (!hasItalic && styles.length === 0)
      const sortedWeights = [...weights].sort((a, b) => a - b)

      if (sortedWeights.length > 0 && hasItalic && hasNormal) {
        // Both normal and italic: use combined ital,wght axis tuples
        // Format: ital,wght@0,100;0,200;...;1,100;1,200;...
        const tuples: string[] = []
        // Normal (ital=0) first
        for (const w of sortedWeights) {
          tuples.push(`0,${w}`)
        }
        // Then italic (ital=1)
        for (const w of sortedWeights) {
          tuples.push(`1,${w}`)
        }
        familyParam += `:ital,wght@${tuples.join(';')}`
      } else if (sortedWeights.length > 0 && hasItalic) {
        // Italic only: use combined ital,wght with ital=1
        const tuples = sortedWeights.map((w) => `1,${w}`)
        familyParam += `:ital,wght@${tuples.join(';')}`
      } else if (sortedWeights.length > 0) {
        // Normal only (or no style specified): use wght axis only
        familyParam += `:wght@${sortedWeights.join(';')}`
      }

      // Manually construct the URL to avoid encoding : and @ characters
      // URLSearchParams.set() would encode them, but Google Fonts needs them unencoded
      const baseUrlWithoutSearch = urlObj.origin + urlObj.pathname
      const existingParams = new URLSearchParams(urlObj.search)

      // Get all existing params except 'family'
      const otherParams: string[] = []
      existingParams.forEach((value, key) => {
        if (key !== 'family') {
          otherParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        }
      })

      const allParams = [`family=${familyParam}`, ...otherParams]

      return `${baseUrlWithoutSearch}?${allParams.join('&')}`
    } catch {
      return baseUrl
    }
  }

  // Load font from Google Fonts URL
  const loadGoogleFontFromUrl = async (url: string, selectedFontName?: string): Promise<string> => {
    const extractedNames = extractFontNamesFromGoogleUrl(url)
    if (extractedNames.length === 0) {
      throw new Error('Could not extract font family name from URL')
    }

    // Use selected font name if provided, otherwise use the first one
    const fontNameToLoad = selectedFontName || extractedNames[0]

    // Use the same ID format that ensureFontLoaded expects so it recognizes the font as already loaded
    // Format: gf-{font-name-lowercase-with-dashes}
    const linkId = `gf-${fontNameToLoad.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    let existingLink = document.getElementById(linkId) as HTMLLinkElement | null

    if (!existingLink) {
      existingLink = document.createElement('link')
      existingLink.id = linkId
      existingLink.rel = 'stylesheet'
      existingLink.href = url
      document.head.appendChild(existingLink)
    } else {
      // Remove old link and create new one to ensure fresh load
      existingLink.remove()
      existingLink = document.createElement('link')
      existingLink.id = linkId
      existingLink.rel = 'stylesheet'
      existingLink.href = url
      document.head.appendChild(existingLink)
    }

    // Wait for stylesheet to load
    await new Promise<void>((resolve, reject) => {
      // Check if already loaded
      if (existingLink!.sheet) {
        resolve()
        return
      }

      // Set up load/error handlers
      const timeout = setTimeout(() => {
        // If sheet is available after timeout, consider it loaded
        if (existingLink!.sheet) {
          resolve()
        } else {
          reject(new Error('Timeout waiting for Google Fonts stylesheet to load'))
        }
      }, 5000) // 5 second timeout

      existingLink!.onload = () => {
        clearTimeout(timeout)
        resolve()
      }
      existingLink!.onerror = () => {
        clearTimeout(timeout)
        reject(new Error('Failed to load Google Fonts stylesheet'))
      }
    })

    // Wait a bit for CSS to parse and font to be available
    await new Promise((resolve) => setTimeout(resolve, 500))

    // Cache the formatted name immediately so it's available when CSS variables are generated
    // getCachedFontFamilyName will format it with quotes and fallback, and cache it
    const { getCachedFontFamilyName } = await import('../../type/fontUtils')
    const formattedName = getCachedFontFamilyName(fontNameToLoad)

    // Also try getActualFontFamilyName which might detect the font from the link and update cache
    try {
      const actualName = await getActualFontFamilyName(fontNameToLoad)
      // Extract just the font name (first part before comma) for storage
      // The cache will have the full formatted version with fallback
      const fontNameOnly = actualName
        .replace(/^["']|["']$/g, '')
        .split(',')[0]
        .trim()
      return fontNameOnly || fontNameToLoad
    } catch (e) {
      console.warn('Error getting actual font family name:', e)
    }

    // Return the font name (cache is already set by getCachedFontFamilyName above)
    return fontNameToLoad
  }

  const handleAccept = async () => {
    setError('')
    setLoading(true)

    try {
      let finalFontName = ''

      if (activeTab === 'google') {
        if (!googleFontsUrl.trim()) {
          setError('Please enter a Google Fonts URL')
          setLoading(false)
          return
        }

        // Validate it's a Google Fonts URL
        if (!googleFontsUrl.includes('fonts.googleapis.com')) {
          setError('Please enter a valid Google Fonts URL (fonts.googleapis.com)')
          setLoading(false)
          return
        }

        // Extract available fonts from URL
        const fonts = extractFontNamesFromGoogleUrl(googleFontsUrl.trim())
        if (fonts.length === 0) {
          setError('Could not extract font family names from URL')
          setLoading(false)
          return
        }

        // Use selected font or first one
        const fontToLoad = fonts[selectedFontIndex] || fonts[0]

        // Check if font already exists (case-insensitive comparison)
        const fontToAddLower = fontToLoad.trim().toLowerCase()
        const isDuplicate = existingFonts.some(
          (existing) => existing.toLowerCase().trim() === fontToAddLower,
        )

        if (isDuplicate) {
          setError('This font family is already added')
          setLoading(false)
          return
        }

        // Extract selected combinations
        const selectedComboArray = Array.from(selectedCombos)
          .map((id) => allWeightStyleCombos.find((c) => c.id === id))
          .filter((c): c is { weight: number; style: string; id: string } => c !== undefined)

        if (selectedComboArray.length === 0) {
          setError('Please select at least one weight+style combination')
          setLoading(false)
          return
        }

        // Extract unique weights and styles from selected combinations
        const weightsArray = [...new Set(selectedComboArray.map((c) => c.weight))].sort(
          (a, b) => a - b,
        )
        const stylesArray = [...new Set(selectedComboArray.map((c) => c.style))]

        // For variable fonts that use the axis range syntax (e.g. wght@100..900) we keep the
        // original URL verbatim — rebuilding it with discrete weights changes the font from a
        // single variable font file to many static files, which changes how the browser handles it.
        const cleanedGoogleFontsUrl = sanitizeGoogleFontsUrl(googleFontsUrl)
        const hasRangeAxis = /[?&]family=[^&]*\d+\.\.\d+/.test(cleanedGoogleFontsUrl)
        const finalUrl = hasRangeAxis
          ? cleanedGoogleFontsUrl
          : buildFontUrl(cleanedGoogleFontsUrl, fontToLoad, weightsArray, stylesArray)

        // Don't load the font here - let onAccept handle it via ensureFontLoaded
        // This avoids conflicts and ensures the URL is properly stored in token extensions first
        finalFontName = fontToLoad

        // Build variants array for token extensions from selected combinations
        const variants: Array<{ weight: string; style: string }> = []
        const weightMap: Record<number, string> = {
          100: 'thin',
          200: 'extra-light',
          300: 'light',
          400: 'regular',
          500: 'medium',
          600: 'semi-bold',
          700: 'bold',
          800: 'extra-bold',
          900: 'black',
        }

        selectedComboArray.forEach((combo) => {
          // Map weight to closest token weight name
          let weightKey: string // default
          if (combo.weight <= 150) weightKey = 'thin'
          else if (combo.weight <= 250) weightKey = 'extra-light'
          else if (combo.weight <= 350) weightKey = 'light'
          else if (combo.weight <= 450) weightKey = 'regular'
          else if (combo.weight <= 550) weightKey = 'medium'
          else if (combo.weight <= 650) weightKey = 'semi-bold'
          else if (combo.weight <= 750) weightKey = 'bold'
          else if (combo.weight <= 850) weightKey = 'extra-bold'
          else weightKey = 'black'

          variants.push({
            weight: `{tokens.font.weights.${weightKey}}`,
            style: `{tokens.font.styles.${combo.style}}`,
          })
        })

        // Call onAccept with font name, URL, variants, and sequence
        setError('')
        try {
          await onAccept(finalFontName, finalUrl, variants, selectedSequence)
          setGoogleFontsUrl('')
          setCustomFontName('')

          setAvailableFonts([])
          setSelectedFontIndex(0)
          setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
          setLoading(false)
          onClose()
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to add font')
          setLoading(false)
        }
        return
      } else {
        // Custom font tab
        if (!customFontName.trim()) {
          setError('Please enter a font family name')
          setLoading(false)
          return
        }

        // Extract selected combinations
        const selectedComboArray = Array.from(selectedCombos)
          .map((id) => allWeightStyleCombos.find((c) => c.id === id))
          .filter((c): c is { weight: number; style: string; id: string } => c !== undefined)

        if (selectedComboArray.length === 0) {
          setError('Please select at least one weight+style combination')
          setLoading(false)
          return
        }

        // Check if font already exists (case-insensitive comparison)
        const fontToAddLower = customFontName.trim().toLowerCase()
        const isDuplicate = existingFonts.some(
          (existing) => existing.toLowerCase().trim() === fontToAddLower,
        )

        if (isDuplicate) {
          setError('This font family is already added')
          setLoading(false)
          return
        }

        // Build variants array for token extensions from selected combinations
        const variants: Array<{ weight: string; style: string }> = []
        const weightMap: Record<number, string> = {
          100: 'thin',
          200: 'extra-light',
          300: 'light',
          400: 'regular',
          500: 'medium',
          600: 'semi-bold',
          700: 'bold',
          800: 'extra-bold',
          900: 'black',
        }

        selectedComboArray.forEach((combo) => {
          // Map weight to closest token weight name
          let weightKey: string // default
          if (combo.weight <= 150) weightKey = 'thin'
          else if (combo.weight <= 250) weightKey = 'extra-light'
          else if (combo.weight <= 350) weightKey = 'light'
          else if (combo.weight <= 450) weightKey = 'regular'
          else if (combo.weight <= 550) weightKey = 'medium'
          else if (combo.weight <= 650) weightKey = 'semi-bold'
          else if (combo.weight <= 750) weightKey = 'bold'
          else if (combo.weight <= 850) weightKey = 'extra-bold'
          else weightKey = 'black'

          variants.push({
            weight: `{tokens.font.weights.${weightKey}}`,
            style: `{tokens.font.styles.${combo.style}}`,
          })
        })

        finalFontName = customFontName.trim()

        // Call onAccept with font name (no URL for custom fonts), variants, and sequence
        setError('')
        try {
          await onAccept(finalFontName, undefined, variants, selectedSequence, customFontFallback)
          setGoogleFontsUrl('')
          setCustomFontName('')
          setCustomFontFallback('sans-serif')

          setAvailableFonts([])
          setSelectedFontIndex(0)
          setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
          setLoading(false)
          onClose()
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to add font')
          setLoading(false)
        }
        return
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load font')
      setLoading(false)
    }
  }

  const handleClose = () => {
    setGoogleFontsUrl('')
    setCustomFontName('')
    setCustomFontFallback('sans-serif')
    const newDefault =
      currentSequence || availableSequences[availableSequences.length - 1] || availableSequences[0]
    setSelectedSequence(newDefault)
    setAvailableFonts([])
    setSelectedFontIndex(0)
    setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
    setError('')
    setActiveTab('google')
    onClose()
  }

  if (!open) return null

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      title="Add font family"
      layer="layer-2"
      primaryActionLabel={loading ? 'Adding...' : 'Add Font'}
      onPrimaryAction={handleAccept}
      secondaryActionLabel="Cancel"
      onSecondaryAction={handleClose}
      showFooter={true}
      scrollable={true}
      primaryActionDisabled={
        loading ||
        (activeTab === 'google' && (!googleFontsUrl.trim() || selectedCombos.size === 0)) ||
        (activeTab === 'custom' && (!customFontName.trim() || selectedCombos.size === 0))
      }
      secondaryActionDisabled={loading}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--recursica_brand_dimensions_general_lg)',
        }}
      >
        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--recursica_brand_dimensions_general_default)',
            borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
            flexShrink: 0,
          }}
        >
          <button
            onClick={() => {
              setActiveTab('google')
              setError('')
            }}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 'var(--recursica_brand_dimensions_general_default)',
              borderBottom: `2px solid ${activeTab === 'google' ? `var(--recursica_brand_palettes_core_interactive)` : 'transparent'}`,
              color:
                activeTab === 'google'
                  ? `var(--recursica_brand_palettes_core_interactive)`
                  : `var(${genericLayerText(0, 'color')})`,
              opacity:
                activeTab === 'google'
                  ? `var(${genericLayerText(0, 'high-emphasis')})`
                  : `var(${genericLayerText(0, 'low-emphasis')})`,
              cursor: 'pointer',
              fontSize: 'var(--recursica_brand_typography_body-font-size)',
              fontWeight:
                activeTab === 'google'
                  ? 'var(--recursica_brand_typography_body-font-weight)'
                  : '400',
            }}
          >
            Google Fonts
          </button>
          <button
            onClick={() => {
              setActiveTab('custom')
              setError('')
              // Select all combinations by default when switching to custom tab
              setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
            }}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 'var(--recursica_brand_dimensions_general_default)',
              borderBottom: `2px solid ${activeTab === 'custom' ? `var(--recursica_brand_palettes_core_interactive)` : 'transparent'}`,
              color:
                activeTab === 'custom'
                  ? `var(--recursica_brand_palettes_core_interactive)`
                  : `var(${genericLayerText(0, 'color')})`,
              opacity:
                activeTab === 'custom'
                  ? `var(${genericLayerText(0, 'high-emphasis')})`
                  : `var(${genericLayerText(0, 'low-emphasis')})`,
              cursor: 'pointer',
              fontSize: 'var(--recursica_brand_typography_body-font-size)',
              fontWeight:
                activeTab === 'custom'
                  ? 'var(--recursica_brand_typography_body-font-weight)'
                  : '400',
            }}
          >
            Custom Font
          </button>
        </div>

        {/* Tab Content - Scrollable area handled by Modal prop */}
        <div>
          <div
            style={{
              display: 'grid',
              gap: 'var(--recursica_brand_dimensions_general_md)',
              paddingBottom: 'var(--recursica_brand_dimensions_general_md)',
            }}
          >
            {activeTab === 'google' ? (
              <>
                <div
                  style={{ display: 'grid', gap: 'var(--recursica_brand_dimensions_general_md)' }}
                >
                  <div>
                    <label
                      style={{
                        display: 'block',
                        marginBottom: 'var(--recursica_brand_dimensions_general_default)',
                        fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                        color: `var(${genericLayerText(0, 'color')})`,
                        opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                      }}
                    >
                      Google Fonts URL
                    </label>
                    <TextField
                      type="url"
                      placeholder="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700"
                      value={googleFontsUrl}
                      onChange={(e) => {
                        const url = e.target.value
                        setGoogleFontsUrl(url)
                        setError('')
                        // Extract available fonts when URL changes
                        if (url.includes('fonts.googleapis.com')) {
                          const fonts = extractFontNamesFromGoogleUrl(url)
                          setAvailableFonts(fonts)
                          setSelectedFontIndex(0)

                          // Default selection: only the weights present in the URL, normal style only
                          // (unless the URL explicitly includes ital axis, which means italic is supported)
                          try {
                            const urlObj = new URL(url)
                            const familyParams = urlObj.searchParams.getAll('family')
                            const firstParam = familyParams[0] || ''
                            const hasItalicAxis = firstParam.includes('ital')

                            // Extract weights from the URL. Supports both:
                            //   discrete: wght@400;500;600;700
                            //   range:    wght@100..900
                            const wghtMatch = firstParam.match(/wght@([\d;.,]+)/)
                            let urlWeights: number[] = []
                            if (wghtMatch) {
                              const raw = wghtMatch[1]
                              const rangeMatch = raw.match(/^(\d+)\.\.(\d+)$/)
                              if (rangeMatch) {
                                // Range format: include all standard Google Fonts weights in range
                                const lo = Number(rangeMatch[1])
                                const hi = Number(rangeMatch[2])
                                urlWeights = [100, 200, 300, 400, 500, 600, 700, 800, 900].filter(
                                  (w) => w >= lo && w <= hi,
                                )
                              } else {
                                urlWeights = raw
                                  .split(/[;,]/)
                                  .map(Number)
                                  .filter((n) => !isNaN(n) && n >= 100 && n <= 900)
                              }
                            }

                            if (urlWeights.length > 0) {
                              const defaultCombos = new Set<string>()
                              urlWeights.forEach((w) => {
                                defaultCombos.add(`${w}-normal`)
                                if (hasItalicAxis) defaultCombos.add(`${w}-italic`)
                              })
                              setSelectedCombos(defaultCombos)
                            } else {
                              // Could not parse weights — default to all normal combos
                              setSelectedCombos(
                                new Set(
                                  allWeightStyleCombos
                                    .filter((c) => c.style === 'normal')
                                    .map((c) => c.id),
                                ),
                              )
                            }
                          } catch {
                            setSelectedCombos(
                              new Set(
                                allWeightStyleCombos
                                  .filter((c) => c.style === 'normal')
                                  .map((c) => c.id),
                              ),
                            )
                          }
                        } else {
                          setAvailableFonts([])
                          setSelectedFontIndex(0)
                          setSelectedCombos(new Set())
                        }
                      }}
                      state={error ? 'error' : 'default'}
                      errorText={error}
                      layer="layer-1"
                      style={{ width: '100%' }}
                    />
                    <div
                      style={{
                        marginTop: 'var(--recursica_brand_dimensions_general_default)',
                        fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                        color: `var(${genericLayerText(0, 'color')})`,
                        opacity: `var(${genericLayerText(0, 'low-emphasis')})`,
                      }}
                    >
                      Paste a Google Fonts URL. The font family name will be extracted
                      automatically.
                    </div>
                  </div>

                  <div>
                    <Dropdown
                      label="Sequence Position"
                      value={selectedSequence}
                      onChange={(val) => {
                        setSelectedSequence(val)
                        setError('')
                      }}
                      items={availableSequences.map((seq) => ({
                        value: seq,
                        label: seq.charAt(0).toUpperCase() + seq.slice(1),
                      }))}
                      layer="layer-1"
                      style={{ width: '100%' }}
                      zIndex={30000}
                    />
                  </div>

                  {availableFonts.length > 1 && (
                    <div>
                      <Dropdown
                        label={`Select font to add (${availableFonts.length} fonts found):`}
                        value={String(selectedFontIndex)}
                        onChange={(val) => {
                          const idx = Number(val)
                          setSelectedFontIndex(idx)
                          // Reset selection when font changes
                          setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
                        }}
                        items={availableFonts.map((font, index) => ({
                          value: String(index),
                          label: font,
                        }))}
                        layer="layer-1"
                        style={{ width: '100%' }}
                        zIndex={30000}
                      />
                    </div>
                  )}

                  {/* Weight+Style Combination Selection - Table Layout */}
                  {availableFonts.length > 0 && (
                    <div style={{ marginTop: 'var(--recursica_brand_dimensions_general_md)' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--recursica_brand_dimensions_general_default)',
                          marginBottom: 'var(--recursica_brand_dimensions_general_md)',
                        }}
                      >
                        <span
                          style={{
                            fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                            color: `var(${genericLayerText(0, 'color')})`,
                            opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                          }}
                        >
                          Select weight+style combinations:
                        </span>
                        <Checkbox
                          checked={allCheckboxState.checked}
                          indeterminate={allCheckboxState.indeterminate}
                          onChange={(checked) => {
                            if (checked) {
                              setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
                            } else {
                              setSelectedCombos(new Set())
                            }
                          }}
                          label="All"
                        />
                      </div>

                      {/* Table with weights as rows and styles as columns */}
                      <div
                        style={{
                          overflowX: 'auto',
                          border: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                          borderRadius: 'var(--recursica_brand_dimensions_border-radii_default)',
                        }}
                      >
                        <table
                          style={{
                            width: '100%',
                            borderCollapse: 'collapse',
                            fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                            tableLayout: 'fixed',
                          }}
                        >
                          <thead>
                            <tr>
                              <th
                                style={{
                                  padding: 'var(--recursica_brand_dimensions_general_default)',
                                  textAlign: 'left',
                                  borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                                  color: `var(${genericLayerText(0, 'color')})`,
                                  opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                                  fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
                                }}
                              >
                                Weight
                              </th>
                              {styles.map((style) => (
                                <th
                                  key={style}
                                  style={{
                                    padding: 'var(--recursica_brand_dimensions_general_default)',
                                    textAlign: 'center',
                                    borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                                    color: `var(${genericLayerText(0, 'color')})`,
                                    opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                                    fontWeight:
                                      'var(--recursica_brand_typography_body-font-weight)',
                                    textTransform: 'capitalize',
                                    width: '50%',
                                  }}
                                >
                                  {style}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {weights.map((weight) => (
                              <tr
                                key={weight}
                                style={{
                                  borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                                }}
                              >
                                <td
                                  style={{
                                    padding: 'var(--recursica_brand_dimensions_general_default)',
                                    color: `var(${genericLayerText(0, 'color')})`,
                                    opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                                    fontWeight:
                                      'var(--recursica_brand_typography_body-font-weight)',
                                  }}
                                >
                                  {weight}
                                </td>
                                {styles.map((style) => {
                                  const comboId = `${weight}-${style}`
                                  const isSelected = selectedCombos.has(comboId)
                                  return (
                                    <td
                                      key={style}
                                      style={{
                                        padding:
                                          'var(--recursica_brand_dimensions_general_default)',
                                        textAlign: 'center',
                                        verticalAlign: 'middle',
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: 'inline-flex',
                                          justifyContent: 'center',
                                          alignItems: 'center',
                                        }}
                                      >
                                        <Checkbox
                                          checked={isSelected}
                                          onChange={(checked) => {
                                            const newCombos = new Set(selectedCombos)
                                            if (checked) {
                                              newCombos.add(comboId)
                                            } else {
                                              newCombos.delete(comboId)
                                            }
                                            setSelectedCombos(newCombos)
                                          }}
                                        />
                                      </div>
                                    </td>
                                  )
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  {availableFonts.length === 1 && (
                    <div
                      style={{
                        marginTop: 'var(--recursica_brand_dimensions_general_default)',
                        padding: 'var(--recursica_brand_dimensions_general_default)',
                        borderRadius: 'var(--recursica_brand_dimensions_border-radii_default)',
                        background: `var(${genericLayerProperty(1, 'surface')})`,
                        border: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                        fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                        color: `var(${genericLayerText(0, 'color')})`,
                      }}
                    >
                      Font detected: <strong>{availableFonts[0]}</strong>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div
                  style={{ display: 'grid', gap: 'var(--recursica_brand_dimensions_general_md)' }}
                >
                  <div>
                    <Dropdown
                      label="Sequence"
                      value={selectedSequence}
                      onChange={(val) => {
                        setSelectedSequence(val)
                        setError('')
                      }}
                      items={availableSequences.map((seq) => ({
                        value: seq,
                        label: seq.charAt(0).toUpperCase() + seq.slice(1),
                      }))}
                      layer="layer-1"
                      style={{ width: '100%' }}
                      zIndex={30000}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        marginBottom: 'var(--recursica_brand_dimensions_general_default)',
                        fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                        color: `var(${genericLayerText(0, 'color')})`,
                        opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                      }}
                    >
                      Font Family Name
                    </label>
                    <TextField
                      placeholder="My Custom Font"
                      value={customFontName}
                      onChange={(e) => {
                        setCustomFontName(e.target.value)
                        setError('')
                      }}
                      state={error ? 'error' : 'default'}
                      errorText={error}
                      layer="layer-1"
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div>
                    <Dropdown
                      label="Font Category"
                      value={customFontFallback}
                      onChange={(val) => {
                        setCustomFontFallback(val as 'serif' | 'sans-serif')
                        setError('')
                      }}
                      items={[
                        { value: 'sans-serif', label: 'Sans-serif' },
                        { value: 'serif', label: 'Serif' },
                      ]}
                      layer="layer-1"
                      style={{ width: '100%' }}
                      zIndex={30000}
                    />
                  </div>

                  <div style={{ marginTop: 'var(--recursica_brand_dimensions_general_md)' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--recursica_brand_dimensions_general_default)',
                        marginBottom: 'var(--recursica_brand_dimensions_general_md)',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                          color: `var(${genericLayerText(0, 'color')})`,
                          opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                        }}
                      >
                        Select weight+style combinations:
                      </span>
                      <Checkbox
                        checked={allCheckboxState.checked}
                        indeterminate={allCheckboxState.indeterminate}
                        onChange={(checked) => {
                          if (checked) {
                            setSelectedCombos(new Set(allWeightStyleCombos.map((c) => c.id)))
                          } else {
                            setSelectedCombos(new Set())
                          }
                        }}
                        label="All"
                      />
                    </div>

                    <div
                      style={{
                        overflowX: 'auto',
                        border: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                        borderRadius: 'var(--recursica_brand_dimensions_border-radii_default)',
                      }}
                    >
                      <table
                        style={{
                          width: '100%',
                          borderCollapse: 'collapse',
                          fontSize: 'var(--recursica_brand_typography_caption-font-size)',
                          tableLayout: 'fixed',
                        }}
                      >
                        <thead>
                          <tr>
                            <th
                              style={{
                                padding: 'var(--recursica_brand_dimensions_general_default)',
                                textAlign: 'left',
                                borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                                color: `var(${genericLayerText(0, 'color')})`,
                                opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                                fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
                              }}
                            >
                              Weight
                            </th>
                            {styles.map((style) => (
                              <th
                                key={style}
                                style={{
                                  padding: 'var(--recursica_brand_dimensions_general_default)',
                                  textAlign: 'center',
                                  borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                                  color: `var(${genericLayerText(0, 'color')})`,
                                  opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                                  fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
                                  textTransform: 'capitalize',
                                  width: '50%',
                                }}
                              >
                                {style}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {weights.map((weight) => (
                            <tr
                              key={weight}
                              style={{
                                borderBottom: `1px solid var(${genericLayerProperty(1, 'border-color')})`,
                              }}
                            >
                              <td
                                style={{
                                  padding: 'var(--recursica_brand_dimensions_general_default)',
                                  color: `var(${genericLayerText(0, 'color')})`,
                                  opacity: `var(${genericLayerText(0, 'high-emphasis')})`,
                                  fontWeight: 'var(--recursica_brand_typography_body-font-weight)',
                                }}
                              >
                                {weight}
                              </td>
                              {styles.map((style) => {
                                const comboId = `${weight}-${style}`
                                const isSelected = selectedCombos.has(comboId)
                                return (
                                  <td
                                    key={style}
                                    style={{
                                      padding: 'var(--recursica_brand_dimensions_general_default)',
                                      textAlign: 'center',
                                      verticalAlign: 'middle',
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'inline-flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                      }}
                                    >
                                      <Checkbox
                                        checked={isSelected}
                                        onChange={(checked) => {
                                          const newCombos = new Set(selectedCombos)
                                          if (checked) {
                                            newCombos.add(comboId)
                                          } else {
                                            newCombos.delete(comboId)
                                          }
                                          setSelectedCombos(newCombos)
                                        }}
                                      />
                                    </div>
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: 'var(--recursica_brand_dimensions_general_default)',
              borderRadius: 'var(--recursica_brand_dimensions_border-radii_default)',
              background: `var(--recursica_brand_palettes_core_error-50_color_tone)`,
              border: `1px solid var(--recursica_brand_palettes_core_error-200_color_tone)`,
              fontSize: 'var(--recursica_brand_typography_caption-font-size)',
              color: `var(--recursica_brand_palettes_core_error-200_color_tone)`,
              marginTop: 'var(--recursica_brand_dimensions_general_md)',
              flexShrink: 0,
            }}
          >
            {error}
          </div>
        )}
      </div>
    </Modal>
  )
}
