/**
 * Typed readers for values taken from the `mantine` escape hatch
 * (`LibrarySpecificProps['mantine']`).
 *
 * The escape hatch is an open bag of raw Mantine props, so its values are `unknown`. The local
 * adapters merge a few of them (`style`, `styles`, `classNames`, ...) into their own props; these
 * helpers return such a value only when it has the shape being merged.
 */

import { isValidElement, type CSSProperties, type ReactNode } from 'react'

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStyleObject(value: unknown): value is CSSProperties {
  return isPlainObject(value)
}

/** A style object (e.g. `mantine.style`, `mantine.itemStyle`). */
export function passThroughStyle(value: unknown): CSSProperties | undefined {
  return isStyleObject(value) ? value : undefined
}

/** Mantine's per-part `styles` object, keeping only the parts that hold style objects. */
export function passThroughStyles(value: unknown): Record<string, CSSProperties> | undefined {
  if (!isPlainObject(value)) return undefined
  const styles: Record<string, CSSProperties> = {}
  for (const [part, style] of Object.entries(value)) {
    if (isStyleObject(style)) styles[part] = style
  }
  return styles
}

/** Mantine's per-part `classNames` object, keeping only the parts that hold strings. */
export function passThroughClassNames(value: unknown): Record<string, string> | undefined {
  if (!isPlainObject(value)) return undefined
  const classNames: Record<string, string> = {}
  for (const [part, className] of Object.entries(value)) {
    if (typeof className === 'string') classNames[part] = className
  }
  return classNames
}

/** A renderable node (e.g. `mantine.rightSection`): an element, string or number. */
export function passThroughNode(value: unknown): ReactNode {
  return isValidElement(value) || typeof value === 'string' || typeof value === 'number'
    ? value
    : undefined
}
