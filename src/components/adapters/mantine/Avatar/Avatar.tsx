/**
 * Mantine Avatar Adapter
 *
 * Not a 1:1 pass-through. Confirmed against @recursica/adapter-mantine-v8's own Avatar source
 * (its `RecursicaAvatarProps` plus the underlying Mantine `AvatarProps`, with `variant` |
 * `size` | `color` | `radius` re-declared by Recursica):
 *
 *   - `fallback` maps onto `children` (JSX content), not a prop.
 *   - `sizeVariant` -> `size`: Forge's 'small' | 'default' | 'large' union is *exactly*
 *     `RecursicaAvatarProps['size']` — a clean rename, values line up 1:1.
 *   - `colorVariant` -> `variant` is NOT a clean rename, despite that being the initial
 *     assumption: Forge's colorVariant is a compound value (content type + style, e.g.
 *     'icon-ghost', 'text-solid', 'image' — see utils/getComponentColorVars.ts and
 *     adapters/Avatar.tsx, which already split it exactly this way for CSS var lookups),
 *     while the real `variant` is style-only ('solid' | 'outline' | 'ghost' | custom). The real
 *     component (confirmed from the adapter's own source, not just its .d.ts) auto-detects
 *     content type from *which* of `src` / `icon` / `children` is actually populated — it
 *     doesn't take a content-type prop at all — so the two halves of colorVariant have two
 *     different real destinations: the style suffix resolves to `variant`, and the content
 *     prefix decides whether `fallback` is routed into `icon` (content type "icon") or
 *     `children` (content type "text"). Both are genuine reshapes, done as literal
 *     attributes below so each is independently type-checked.
 *
 * `shape` removed from AvatarProps entirely (2026-08) — see common/Avatar.ts.
 */

import React from 'react'
import { Avatar as MantineAvatar } from '@recursica/adapter-mantine-v8'
import type { AvatarProps as MantineAvatarProps } from '@recursica/adapter-mantine-v8'
import type { AvatarProps } from '../../common/Avatar'
import type { AssertWired } from '../../common/wiringCheck'

/** Style suffix of a compound colorVariant ('text-ghost', 'icon-solid', 'icon', 'image', ...)
 *  passed to the real Avatar's style-only `variant`, which accepts custom style names. A bare
 *  content type defaults to "solid", as in utils/getComponentColorVars.ts; 'image' has no
 *  real style equivalent. */
function resolveAvatarVariant(
  colorVariant: AvatarProps['colorVariant'],
): MantineAvatarProps['variant'] {
  if (!colorVariant || colorVariant === 'image') return undefined
  const separator = colorVariant.indexOf('-')
  return separator === -1 ? 'solid' : colorVariant.slice(separator + 1)
}

export default React.forwardRef<HTMLDivElement, AvatarProps>(function Avatar(
  { src, alt, fallback, colorVariant, sizeVariant, mantine },
  ref,
) {
  const isIconContent = colorVariant?.startsWith('icon') ?? false
  return (
    <MantineAvatar
      src={src}
      alt={alt}
      icon={isIconContent ? fallback : undefined}
      variant={resolveAvatarVariant(colorVariant)}
      size={sizeVariant}
      {...mantine}
      ref={ref}
    >
      {isIconContent ? undefined : fallback}
    </MantineAvatar>
  )
})

// Compile-time only — fails the build the moment AvatarProps declares a prop with no real,
// type-compatible home on the real Avatar (directly, or via the rename below). `fallback` and
// `colorVariant` are excluded: both are explicitly translated above (see header comment for
// why `colorVariant` is a reshape, not a straight rename), so checking their untranslated
// shape here would be a false positive.
type _Wiring = AssertWired<
  AvatarProps,
  typeof MantineAvatar,
  'layer' | 'elevation' | 'mantine' | 'className' | 'style' | 'fallback' | 'colorVariant',
  { sizeVariant: 'size' }
>
void (true satisfies _Wiring)
