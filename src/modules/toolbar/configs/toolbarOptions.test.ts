import { describe, expect, it } from 'vitest'

const configs = import.meta.glob<unknown>('./*.toolbar.json', { eager: true, import: 'default' })

/** Every `options` list in a toolbar config, with where it was found. */
function optionLists(node: unknown, path: string, out: Array<{ path: string; values: unknown[] }>) {
  if (Array.isArray(node)) {
    node.forEach((child, i) => optionLists(child, `${path}[${i}]`, out))
    return out
  }
  if (node && typeof node === 'object') {
    for (const [key, child] of Object.entries(node)) {
      if (key === 'options' && Array.isArray(child)) {
        out.push({
          path: `${path}.options`,
          values: child.map((option: unknown) =>
            option && typeof option === 'object' && 'value' in option ? option.value : option,
          ),
        })
      }
      optionLists(child, `${path}.${key}`, out)
    }
  }
  return out
}

describe('toolbar configs', () => {
  // Mantine's Select throws on a repeated value, which breaks the whole toolbar section.
  it.each(Object.entries(configs))('%s gives every option a distinct value', (_file, config) => {
    const duplicates = optionLists(config, '', [])
      .map(({ path, values }) => ({
        path,
        repeated: values.filter((value, i) => values.indexOf(value) !== i),
      }))
      .filter(({ repeated }) => repeated.length > 0)
    expect(duplicates).toEqual([])
  })
})
