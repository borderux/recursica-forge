import { useState, useMemo } from 'react'
import { Box, Title, Text, Group, Paper, Table } from '@mantine/core'
import { Accordion } from '../../components/adapters/Accordion'
import type { AccordionItem } from '../../components/adapters/Accordion'
import { Badge } from '../../components/adapters/Badge'
import { SegmentedControl } from '../../components/adapters/SegmentedControl'
import { isJsonObject, parseJson } from '../../core/types/json'
import type { JsonObject, JsonValue } from '../../core/types/json'

interface Diff extends JsonObject {
  path: string
  before?: JsonValue
  after?: JsonValue
  changed?: boolean
}

const isDiff = (value: JsonValue): value is Diff =>
  isJsonObject(value) &&
  typeof value.path === 'string' &&
  (value.changed === undefined || typeof value.changed === 'boolean')

// Objects are shown as JSON rather than through String(), which would print "[object Object]"
const formatDiffValue = (value: JsonValue | undefined): string => {
  if (value === null) return 'null'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

// Helper to determine if a diff is effectively unchanged
const isDiffUnchanged = (diff: Diff) => {
  return diff.changed === false || JSON.stringify(diff.before) === JSON.stringify(diff.after)
}

// Helper to count changed items in a group
const getChangedCount = (diffs: Diff[]) => {
  return diffs.filter((d) => !isDiffUnchanged(d)).length
}

// Formatting helper to highlight differences from the first point of divergence
const renderHighlightedValue = (val: JsonValue | undefined, other: JsonValue | undefined) => {
  const s = formatDiffValue(val)
  const o = formatDiffValue(other)

  // If identical, just return plain
  if (s === o) {
    return (
      <Text span size="xs" inherit>
        {s === '' ? '""' : s}
      </Text>
    )
  }

  // Reference token highlighting: bold from the first difference to the end
  if (s.startsWith('{') && s.endsWith('}') && o.startsWith('{') && o.endsWith('}')) {
    const pathS = s.slice(1, -1)
    const pathO = o.slice(1, -1)
    const partsS = pathS.split('.')
    const partsO = pathO.split('.')

    let firstDiffIdx = -1
    for (let i = 0; i < Math.max(partsS.length, partsO.length); i++) {
      if (partsS[i] !== partsO[i]) {
        firstDiffIdx = i
        break
      }
    }

    if (firstDiffIdx !== -1) {
      const prefix = partsS.slice(0, firstDiffIdx).join('.')
      const diff = partsS.slice(firstDiffIdx).join('.')
      return (
        <Text span size="xs" inherit>
          {'{'}
          {prefix}
          {prefix ? '.' : ''}
          <Text span fw={700} inherit>
            {diff}
          </Text>
          {'}'}
        </Text>
      )
    }
  }

  // For non-references, bold the whole thing if changed
  return (
    <Text span size="xs" fw={700} inherit>
      {s === '' ? '""' : s}
    </Text>
  )
}

const readStoredDiffs = (): Diff[] => {
  try {
    const stored = sessionStorage.getItem('randomizer_diffs')
    if (!stored) return []
    const parsed = parseJson(stored)
    return Array.isArray(parsed) ? parsed.filter(isDiff) : []
  } catch {
    return []
  }
}

export function RandomizerResults() {
  const [filterMode, setFilterMode] = useState<string>('all')

  const allDiffs: Diff[] = useMemo(() => readStoredDiffs(), [])

  const filteredDiffs = useMemo(() => {
    if (filterMode === 'all') return allDiffs
    if (filterMode === 'light') return allDiffs.filter((d) => !d.path.includes('.modes.dark.'))
    if (filterMode === 'dark') return allDiffs.filter((d) => !d.path.includes('.modes.light.'))
    return allDiffs
  }, [allDiffs, filterMode])

  const tokenDiffs = filteredDiffs.filter((d) => d.path.startsWith('tokens.'))
  const themeDiffs = filteredDiffs.filter((d) => d.path.startsWith('theme.'))

  // Group tokens by category
  const tokenGroupsMap: Record<string, Diff[]> = {}
  tokenDiffs.forEach((d) => {
    const cleanPath = d.path.replace('tokens.', '').replace(/\.\$value$/, '')
    const parts = cleanPath.split('.')
    let groupName = parts[0]
    if (groupName === 'font' && parts.length > 1) {
      groupName = `font-${parts[1]}`
    }
    if (!tokenGroupsMap[groupName]) tokenGroupsMap[groupName] = []
    tokenGroupsMap[groupName].push(d)
  })

  // Group theme diffs dynamically by section
  const themeGroupsMap: Record<string, Diff[]> = {
    'Core Properties': [],
    Type: [],
    Palettes: [],
    Elevations: [],
    Layers: [],
    Dimensions: [],
    Other: [],
  }

  themeDiffs.forEach((d) => {
    const p = d.path
    if (p.includes('.dimensions.')) {
      themeGroupsMap['Dimensions'].push(d)
    } else if (p.includes('.typography.')) {
      themeGroupsMap['Type'].push(d)
    } else if (
      p.includes('.palettes.core') ||
      p.includes('.core-colors.') ||
      p.includes('.elements.interactive.') ||
      p.includes('.text-emphasis.') ||
      p.includes('.states.')
    ) {
      themeGroupsMap['Core Properties'].push(d)
    } else if (p.includes('.palettes.')) {
      themeGroupsMap['Palettes'].push(d)
    } else if (p.includes('.elevations.')) {
      themeGroupsMap['Elevations'].push(d)
    } else if (p.includes('.layers.')) {
      if (
        p.includes('layer-0') &&
        (p.includes('.elements.') ||
          p.includes('.properties.surface') ||
          p.includes('.properties.border-color'))
      ) {
        themeGroupsMap['Core Properties'].push(d)
      } else {
        themeGroupsMap['Layers'].push(d)
      }
    } else {
      themeGroupsMap['Other'].push(d)
    }
  })

  // Sort diffs alphabetically
  ;[tokenGroupsMap, themeGroupsMap].forEach((map) => {
    Object.keys(map).forEach((key) => map[key].sort((a, b) => a.path.localeCompare(b.path)))
  })

  const formatPath = (path: string) => {
    const clean = path.replace(/\.\$value$/, '')
    if (clean.startsWith('theme.brand.modes.')) {
      const parts = clean.split('.')
      // parts[3] is light/dark
      if (filterMode === 'all') {
        return parts.slice(3).join('.') // light.palettes...
      } else {
        return parts.slice(4).join('.') // palettes...
      }
    }
    if (clean.startsWith('tokens.')) return clean.replace('tokens.', '')
    return clean
  }

  const renderDiffTable = (diffs: Diff[]) => (
    <Table striped highlightOnHover withTableBorder withColumnBorders>
      <Table.Thead>
        <Table.Tr>
          <Table.Th style={{ width: '40%' }}>Key</Table.Th>
          <Table.Th style={{ width: '30%' }}>Before</Table.Th>
          <Table.Th style={{ width: '30%' }}>After</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {diffs.map((diff) => {
          const isUnchanged = isDiffUnchanged(diff)
          const beforeFormatted = renderHighlightedValue(diff.before, diff.after)
          const afterFormatted = renderHighlightedValue(diff.after, diff.before)
          return (
            <Table.Tr key={diff.path}>
              <Table.Td>
                <Text size="sm">{formatPath(diff.path)}</Text>
              </Table.Td>
              <Table.Td>{beforeFormatted}</Table.Td>
              <Table.Td>
                {!isUnchanged ? afterFormatted : <Badge variant="warning">Unchanged</Badge>}
              </Table.Td>
            </Table.Tr>
          )
        })}
      </Table.Tbody>
    </Table>
  )

  // Build accordion items from all groups
  const accordionItems: AccordionItem[] = []

  // Token groups
  Object.keys(tokenGroupsMap).forEach((groupName) => {
    const diffs = tokenGroupsMap[groupName]
    const changed = getChangedCount(diffs)
    accordionItems.push({
      id: `tokens-${groupName}`,
      title: (
        <Group>
          <Text>
            Tokens: {groupName.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
          </Text>
          <Badge variant={changed === diffs.length ? 'success' : 'alert'}>
            {changed} / {diffs.length} randomized
          </Badge>
        </Group>
      ),
      content: renderDiffTable(diffs),
    })
  })

  // Theme groups
  Object.keys(themeGroupsMap)
    .filter((k) => themeGroupsMap[k].length > 0)
    .forEach((groupName) => {
      const diffs = themeGroupsMap[groupName]
      const changed = getChangedCount(diffs)
      accordionItems.push({
        id: `theme-${groupName}`,
        title: (
          <Group>
            <Text>Theme: {groupName}</Text>
            <Badge variant={changed === diffs.length ? 'success' : 'alert'}>
              {changed} / {diffs.length} randomized
            </Badge>
          </Group>
        ),
        content: renderDiffTable(diffs),
      })
    })

  const totalChanged = filteredDiffs.filter((d) => !isDiffUnchanged(d)).length

  return (
    <Box p="xl" w="100%">
      <Group justify="space-between" mb="lg">
        <Title order={2}>Randomizer Results</Title>
        <SegmentedControl
          value={filterMode}
          onChange={setFilterMode}
          items={[
            { label: 'All', value: 'all' },
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
          ]}
        />
      </Group>

      {filteredDiffs.length === 0 ? (
        <Text c="dimmed">No changes detected or session expired.</Text>
      ) : (
        <Paper shadow="sm" p="md" withBorder>
          <Text fw={700} mb="md">
            Total Changed Properties: {totalChanged} / {filteredDiffs.length}
          </Text>
          <Accordion items={accordionItems} allowMultiple layer="layer-1" />
        </Paper>
      )}
    </Box>
  )
}
