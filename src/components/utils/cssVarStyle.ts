import type { CSSProperties } from 'react'

/**
 * A React style object that may also set CSS custom properties, e.g.
 * `{ color: 'red', '--button-bg': 'var(--x)' }`. Use it instead of casting a style object to
 * `any` or `CSSProperties` to get custom properties past the type checker.
 */
export type CssVarStyle = CSSProperties & {
  [customProperty: `--${string}`]: string | number | undefined
}
