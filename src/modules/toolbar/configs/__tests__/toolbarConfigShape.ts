import { type JsonValue, isDtcgToken, isJsonObject, objectAt } from '../../../../core/types/json'

/**
 * The loosely-checked shape of a `*.toolbar.json` file as the config tests read it. Field types
 * are `unknown` because asserting them is what the tests are for.
 */
export interface ToolbarPropShape {
  icon?: unknown
  label?: unknown
  group?: Record<string, ToolbarPropShape>
}

export interface ToolbarConfigShape {
  properties?: Record<string, ToolbarPropShape>
  variants?: Record<string, { icon?: unknown; label?: unknown }>
}

/** The config's `properties`; a config without them fails the test rather than passing vacuously. */
export function propertiesOf(config: ToolbarConfigShape): Record<string, ToolbarPropShape> {
  if (!config.properties) throw new Error('Toolbar config has no "properties"')
  return config.properties
}

/** Every prop a user edits: the members of each group, and each ungrouped prop. */
export function leafPropsOf(config: ToolbarConfigShape): string[] {
  return Object.entries(propertiesOf(config)).flatMap(([name, prop]) =>
    prop.group ? Object.keys(prop.group) : [name],
  )
}

/** Every group and token name anywhere under a ui-kit component. */
function namesUnder(node: JsonValue | undefined, names: Set<string>): Set<string> {
  if (!isJsonObject(node) || isDtcgToken(node)) return names
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) continue
    names.add(key)
    namesUnder(child, names)
  }
  return names
}

/**
 * Toolbar props that name something the ui-kit component doesn't have. A prop matches when each
 * of its path segments, other than the `properties` and `colors` the toolbar resolves itself, is a
 * group or token name somewhere under the component.
 */
export function propsMissingFromUiKit(
  config: ToolbarConfigShape,
  uikit: JsonValue,
  componentKey: string,
): string[] {
  const component = objectAt(uikit, 'ui-kit', 'components', componentKey)
  if (!component) throw new Error(`Component ${componentKey} not found in recursica_ui-kit.json`)
  const names = namesUnder(component, new Set())
  return leafPropsOf(config).filter((prop) =>
    prop
      .split('.')
      .filter((segment) => segment !== 'properties' && segment !== 'colors')
      .some((segment) => !names.has(segment)),
  )
}
