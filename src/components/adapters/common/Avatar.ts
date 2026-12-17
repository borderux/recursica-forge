/**
 * Avatar — common types
 *
 * Single source of truth for the Avatar prop vocabulary, shared by the dispatcher
 * (`adapters/Avatar.tsx`) and the per-library wrapper (`adapters/mantine/Avatar`).
 */

import type { ComponentLayer, LibrarySpecificProps } from '../../registry/types'

export type AvatarContent = 'text' | 'icon'

export type AvatarColorVariant =
  | 'image'
  | AvatarContent
  | 'text-solid'
  | 'text-ghost'
  | 'icon-solid'
  | 'icon-ghost'
  | `${AvatarContent}-${string}`

export type AvatarProps = {
  src?: string
  alt?: string
  fallback?: React.ReactNode // e.g., initials or icon
  /**
   * Content type, optionally followed by a style: `'text-ghost'`, `'icon-solid'`, `'image'`.
   * The content types are fixed; the style may be a built-in one or a custom style defined in
   * the UI kit, matching the open `RecursicaAvatarProps['variant']` in `@recursica/adapter-common`.
   */
  colorVariant?: AvatarColorVariant
  sizeVariant?: 'small' | 'default' | 'large'
  layer?: ComponentLayer
  elevation?: string // e.g., "elevation-0", "elevation-1", etc.
  /**
   * Removed (2026-08): corner radius is token-driven, not a runtime prop, on every kit —
   * confirmed even Material and Carbon (which used to branch on this) now always resolve
   * border-radius from the CSS var. Raw `@mantine/core`'s Avatar does have a real `radius`
   * prop, and raw MUI's Avatar has a real `variant: 'circular'|'rounded'|'square'`, but the
   * real Mantine adapter has never exposed either, and this brings the other two kits in line
   * with that rather than the reverse.
   */
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps
