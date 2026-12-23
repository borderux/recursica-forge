/**
 * Lets React style objects set CSS custom properties, e.g.
 * `{ color: 'red', '--button-bg': 'var(--x)' }`, with no cast. Standard properties keep their
 * types; only names starting with `--` are added. This is the extension csstype recommends.
 */
import 'react'

declare module 'react' {
  interface CSSProperties {
    [customProperty: `--${string}`]: string | number | undefined
  }
}
