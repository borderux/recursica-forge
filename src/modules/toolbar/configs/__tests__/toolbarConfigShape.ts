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
