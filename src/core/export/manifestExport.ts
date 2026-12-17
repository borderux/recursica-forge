/**
 * recursica_manifest.json export
 *
 * A generated, export-only subset of tokens/brand/ui-kit — never re-imported, so unlike those
 * three it carries no schema/migration burden of its own. It travels alongside them and shares
 * their version.
 *
 * Each registered extractor in manifestExtractors/ picks out the paths belonging to one concern
 * (e.g. cross-component variant references) from any of the three source trees. The manifest is
 * the union of every extractor's picks, each copied verbatim from the matching path in its
 * source — same shape and values, just pruned. Adding a new concern later means adding a new
 * extractor to MANIFEST_EXTRACTORS, not touching this merge/validate logic. If an extractor
 * finds nothing, its concern is simply absent from the output — no bookkeeping needed to know
 * whether it ran.
 */

import {
  cloneJson,
  getJsonPath,
  isJsonObject,
  type JsonObject,
  type JsonValue,
} from '../types/json'
import packageJson from '../../../package.json'
import { breakpointsExtractor } from './manifestExtractors/breakpoints'
import { componentVariantReferencesExtractor } from './manifestExtractors/componentVariantReferences'
import type { ManifestExtractor, ManifestPath, ManifestSources } from './manifestExtractors/types'

const MANIFEST_EXTRACTORS: ManifestExtractor[] = [
  componentVariantReferencesExtractor,
  breakpointsExtractor,
]

function setAtPath(target: JsonObject, path: ManifestPath, value: JsonValue): void {
  let current = target
  for (let i = 0; i < path.length - 1; i++) {
    const segment = path[i]
    const next = current[segment]
    if (isJsonObject(next)) {
      current = next
    } else {
      const created: JsonObject = {}
      current[segment] = created
      current = created
    }
  }
  // Deep clone so the manifest never shares object references with the source export it was built from.
  current[path[path.length - 1]] = cloneJson(value)
}

/** Runs every registered extractor against `sources` and merges their picks into one pruned tree. */
function buildManifestTree(sources: ManifestSources): JsonObject {
  const tree: JsonObject = {}

  for (const extractor of MANIFEST_EXTRACTORS) {
    for (const path of extractor.extract(sources)) {
      const value = getJsonPath(sources, path)
      if (value !== undefined)
        setAtPath(tree, path, extractor.transform ? extractor.transform(value, path) : value)
    }
  }

  return tree
}

/**
 * Confirms every path an extractor picked still carries the same value in the manifest as in
 * the source tree it was built from — catches a future extractor bug before it ships a manifest
 * that's drifted from the files it's supposed to be a pruned view of.
 */
function validateManifestJson(manifestJson: JsonObject, sources: ManifestSources): void {
  const errors: string[] = []

  for (const extractor of MANIFEST_EXTRACTORS) {
    for (const path of extractor.extract(sources)) {
      const source = getJsonPath(sources, path)
      const expected =
        extractor.transform && source !== undefined ? extractor.transform(source, path) : source
      const actual = getJsonPath(manifestJson, path)
      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        errors.push(
          `${path.join('.')}: manifest value does not match its (transformed) source value`,
        )
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `recursica_manifest.json validation failed (${errors.length} error(s)):\n${errors.map((e) => `  - ${e}`).join('\n')}`,
    )
  }
}

/** The tree under a document's root key (`tokens`, `brand`, `ui-kit`), or the document itself. */
function unwrapRoot(json: JsonObject, rootKey: string): JsonObject {
  const root = json[rootKey]
  return isJsonObject(root) ? root : json
}

/**
 * Builds recursica_manifest.json from the already-exported tokens/brand/ui-kit JSON, so the
 * manifest can never drift from the files it ships alongside.
 */
export function exportManifestJson(
  tokensJson: JsonObject,
  brandJson: JsonObject,
  uikitJson: JsonObject,
): JsonObject {
  const sources: ManifestSources = {
    tokens: unwrapRoot(tokensJson, 'tokens'),
    brand: unwrapRoot(brandJson, 'brand'),
    'ui-kit': unwrapRoot(uikitJson, 'ui-kit'),
  }

  const tree = buildManifestTree(sources)

  const manifest: JsonObject = {
    ...tree,
    $extensions: {
      'recursica.metadata': {
        exportedAt: new Date().toISOString(),
        version: packageJson.version,
      },
    },
  }

  validateManifestJson(manifest, sources)

  return manifest
}
