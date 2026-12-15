import { isJsonObject, type JsonValue } from '../../types/json'
import type { ManifestExtractor, ManifestPath, ManifestSources } from './types'

function keysOf(node: JsonValue | undefined): string[] {
  return isJsonObject(node) ? Object.keys(node) : []
}

/**
 * Picks every breakpoint-related subtree: all of `brand.layout-grids.<name>` (the app defines a
 * breakpoint by adding a layout grid with a min/max-width, so these are the breakpoints even when
 * no `breakpoints` tree exists), plus any `tokens.breakpoints.<name>` and `brand.breakpoints.<name>`
 * override subtrees. Raw source is copied; no resolved condition string is computed.
 */
function collectBreakpointPaths(sources: ManifestSources): ManifestPath[] {
  const paths: ManifestPath[] = []

  for (const root of ['tokens', 'brand'] as const) {
    const breakpoints = sources[root].breakpoints
    for (const name of keysOf(breakpoints)) {
      if (!name.startsWith('$')) paths.push([root, 'breakpoints', name])
    }
  }

  const layoutGrids = sources.brand['layout-grids']
  for (const name of keysOf(layoutGrids)) {
    if (!name.startsWith('$')) paths.push(['brand', 'layout-grids', name])
  }

  return paths
}

export const breakpointsExtractor: ManifestExtractor = {
  id: 'breakpoints',
  extract: collectBreakpointPaths,
}
