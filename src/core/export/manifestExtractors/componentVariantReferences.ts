import { getJsonPath, isDtcgToken, isJsonObject, type JsonValue } from '../../types/json'
import type { ManifestExtractor, ManifestPath, ManifestSources } from './types'

/**
 * Finds every token node under ui-kit.components that carries a `recursica.component`
 * extension — a property whose $value references another component's whole group
 * (e.g. `{ui-kit.components.button}`), with `$extensions['recursica.component'].selected-variants`
 * pinning specific variant paths on that component (e.g. `{ui-kit.components.button.variants.styles.solid}`).
 * This is "a component that references a variant of another component."
 */
function collectComponentVariantReferencePaths(sources: ManifestSources): ManifestPath[] {
  const components = sources['ui-kit'].components
  const paths: ManifestPath[] = []

  function walk(node: JsonValue | undefined, path: ManifestPath): void {
    if (!isJsonObject(node)) return

    // Per DTCG, a node with $value is a token — a leaf. Recursion stops there.
    if (isDtcgToken(node)) {
      if (isJsonObject(node.$extensions) && 'recursica.component' in node.$extensions) {
        paths.push(path)
      }
      return
    }

    for (const [key, value] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      walk(value, [...path, key])
    }
  }

  if (!isJsonObject(components)) return paths
  for (const [compName, compData] of Object.entries(components)) {
    walk(compData, ['ui-kit', 'components', compName])
  }

  return paths
}

/**
 * Reduces each `selected-variants` reference (`{ui-kit.components.button.variants.styles.solid}`)
 * to its final segment (`solid`). Values that aren't a `{...}` reference are left untouched.
 */
function reduceSelectedVariants(value: JsonValue): JsonValue {
  const clone: JsonValue = JSON.parse(JSON.stringify(value))
  const selected = getJsonPath(clone, ['$extensions', 'recursica.component', 'selected-variants'])
  if (isJsonObject(selected)) {
    for (const [key, ref] of Object.entries(selected)) {
      if (typeof ref !== 'string') continue
      const match = /^\{(?:.*\.)?([^.{}]+)\}$/.exec(ref)
      if (match) selected[key] = match[1]
    }
  }
  return clone
}

export const componentVariantReferencesExtractor: ManifestExtractor = {
  id: 'component-variant-references',
  extract: collectComponentVariantReferencePaths,
  transform: reduceSelectedVariants,
}
