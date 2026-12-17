import { describe, it, expect } from 'vitest'

// Mantine's Select throws when two options share a value, which crashes the toolbar.
const configs = import.meta.glob<{ default: unknown }>('../*.toolbar.json', { eager: true })

interface Option {
  label: string
  value: string
}

const isOption = (value: unknown): value is Option =>
  typeof value === 'object' && value !== null && 'label' in value && 'value' in value

function duplicateValues(node: unknown, path: string, found: string[]): string[] {
  if (Array.isArray(node)) {
    const options = node.filter(isOption)
    const seen = new Set<string>()
    for (const option of options) {
      if (seen.has(option.value)) found.push(`${path}: ${option.value}`)
      seen.add(option.value)
    }
    node.forEach((child, i) => duplicateValues(child, `${path}[${i}]`, found))
  } else if (typeof node === 'object' && node !== null) {
    for (const [key, child] of Object.entries(node)) duplicateValues(child, `${path}.${key}`, found)
  }
  return found
}

describe('toolbar option values', () => {
  it.each(Object.entries(configs))('%s gives every option in a list its own value', (file, mod) => {
    expect(duplicateValues(mod.default, file, [])).toEqual([])
  })
})
