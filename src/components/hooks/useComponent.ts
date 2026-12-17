/**
 * useComponent Hook
 *
 * Returns the appropriate component implementation based on the current UI kit. Never
 * returns null: a component with nothing registered for the active kit gets
 * NoAdapterImplementation instead, so every dispatcher shows the same honest "not wired
 * up" box rather than each hand-rolling its own blank/fallback state.
 */

import React, { useMemo } from 'react'
import { AdapterErrorBoundary } from './AdapterErrorBoundary'
import { LayerScope } from './LayerScope'
import { applyPropContract } from './adapterPropContract'
import { useUiKit } from '../../modules/uikit/UiKitContext'
import { getComponent } from '../registry'
import { isLocalAdapter } from '../registry/activeAdapter'
import { NoAdapterImplementation } from '../adapters/NoAdapterImplementation'
import type { ComponentName } from '../registry/types'

/**
 * React-owned fields that identify what kind of component something is. Copying any of
 * these from the wrapped component onto our wrapper would change how React renders the
 * wrapper itself. See the copy loop at the bottom of useComponent.
 */
const REACT_INTERNAL_KEYS = new Set([
  '$$typeof',
  '_payload',
  '_init',
  '_result',
  '_status',
  'render',
  'compare',
  'type',
  'displayName',
])

/**
 * Translates Forge's `layer="layer-N"` string into the numeric layer LayerScope wants.
 * Returns null for layer-0 and for anything unparseable.
 *
 * layer-0 returns null on purpose: core/bootstrap.ts puts data-recursica-layer="0" on
 * <html>, so layer-0 variables already resolve ambiently and no wrapper is needed in that
 * (very common) case. Layers 1–3 need an element to carry the attribute.
 */
function toWrapperLayer(layer: unknown): 1 | 2 | 3 | null {
  const match = typeof layer === 'string' ? /^layer-([0-9]+)$/.exec(layer) : null
  const n = match ? Number(match[1]) : typeof layer === 'number' ? layer : NaN
  return n === 1 || n === 2 || n === 3 ? n : null
}

/**
 * Table parts that render inside a `<table>`. They never get a LayerScope wrapper: its
 * `<div style="display: contents">` is invalid inside `<table>`/`<tbody>`/`<tr>` (React's
 * validateDOMNesting warns, and the extra node breaks `tr > td`-style selectors). They don't
 * need one either — the Table root gets the LayerScope, and custom properties inherit from it.
 */
const TABLE_PARTS = new Set<ComponentName>([
  'TableThead',
  'TableTbody',
  'TableTfoot',
  'TableTr',
  'TableHeader',
  'TableCell',
  'TableFooter',
])

/** Props as a dispatcher passes them: Forge's prop vocabulary, plus the `mantine` escape hatch. */
export type DispatchedProps = Record<string, unknown>

export function useComponent(componentName: ComponentName) {
  const { kit } = useUiKit()
  // The Mantine shell renders either the local adapter or the real published one (fixed per page load).
  const adapter = kit === 'mantine' && isLocalAdapter ? 'local' : kit

  return useMemo(() => {
    const Component = getComponent(adapter, componentName)
    if (!Component) {
      // Ignore whatever props/children a dispatcher passes through — there's no real
      // component underneath to receive them, just the "not implemented" box.
      const Fallback = React.forwardRef<unknown, DispatchedProps>(() =>
        React.createElement(NoAdapterImplementation, { componentName }),
      )
      Fallback.displayName = `NoAdapterImplementation(${componentName})`
      return Fallback
    }

    // Return a wrapper that adapts Forge's props for the active adapter before passing them on.
    //
    // forwardRef is required: the real adapter's components are forwardRef/polymorphic and
    // callers do pass refs through the dispatchers. A plain function component would drop
    // them and warn ("Function components cannot be given refs").
    const Wrapper = React.forwardRef<unknown, DispatchedProps>((props, ref) => {
      const { mantine, ...rest } = props

      if (adapter === 'local') {
        // Local adapter keeps the original contract: its own implementations take Forge's props
        // as-is, plus the `mantine` pass-through object.
        const localProps = mantine !== undefined ? { ...rest, mantine } : rest
        return React.createElement(Component, { ...localProps, ref })
      }

      // Mantine is now the real published adapter (@recursica/adapter-mantine-v8), whose prop
      // vocabulary differs from Forge's old local implementations. applyPropContract()
      // renames what has an equivalent and drops what does not — see adapterPropContract.ts.
      //
      // Dropping matters: the adapter does not filter unknown props, so anything it doesn't
      // recognise reaches the DOM and React warns about it. `layer` is handled here rather
      // than in the table because it becomes a wrapper element, not a prop.
      //
      // `style` and `className` are deliberately NOT stripped. The adapter runs its own
      // filterStylingProps() and ignores them unless overStyled is set — letting its real
      // policy apply is the point of using the real adapter.
      //
      // `mantine` (the escape hatch) is handed to the wrapper as-is, outside the contract table:
      // every mantine/<X> wrapper destructures it and spreads it onto the real component last,
      // which is how `overStyled` and raw Mantine props reach it. It was previously dropped
      // here, so the escape hatch silently did nothing on the real adapter.
      const mantineRest = applyPropContract(componentName, rest)
      const element = React.createElement(Component, {
        ...mantineRest,
        ...(mantine !== undefined ? { mantine } : {}),
        ref,
      })
      const wrapperLayer = TABLE_PARTS.has(componentName) ? null : toWrapperLayer(rest.layer)
      // LayerScope, not the adapter's <Layer>: Forge's `layer` prop asks for token
      // resolution, whereas <Layer> paints a surface (border, radius, padding, elevation).
      // Using Layer here drew a box around every control that requested a non-zero layer.
      const layered = wrapperLayer
        ? React.createElement(LayerScope, { layer: wrapperLayer }, element)
        : element

      // Contain render-time throws so one prop-contract mismatch can't blank the route.
      return React.createElement(AdapterErrorBoundary, { componentName }, layered)
    })
    Wrapper.displayName = `AdapterWrapper(${componentName})`

    // Copy over any static properties (like Tabs.List, Tabs.Tab, Tabs.Panel).
    //
    // React's own internal fields must NOT be copied. getComponent() returns a
    // React.lazy object whose own enumerable keys include `$$typeof`, `_payload` and
    // `_init`; assigning those onto Wrapper makes React classify Wrapper as a lazy
    // component and render the underlying component directly, silently skipping this
    // wrapper's body — which would defeat the prop translation, ref forwarding and
    // error boundary above.
    const statics: Array<[string, unknown]> = Object.entries(Component)
    for (const [key, value] of statics) {
      if (REACT_INTERNAL_KEYS.has(key)) continue
      Object.assign(Wrapper, { [key]: value })
    }

    return Wrapper
  }, [adapter, componentName])
}
