/**
 * Mantine Timeline Adapter
 *
 * @recursica/adapter-mantine-v8's Timeline is a COMPOSITION api: it renders `Timeline.Item`
 * children rather than accepting Forge's data-driven `items` array directly. This wrapper is
 * the one place that bridges the two.
 *
 * Per item: `title` and `bullet` are real, matching fields. `description` maps onto the real
 * `Timeline.Item`'s `children` — its own docs describe that slot as "content displayed below
 * the title", which is exactly Forge's `description`. `timestamp` maps onto
 * `RecursicaTimelineItemProps.timestamp`, which the real component was extended to support
 * natively — a wholesale Recursica addition, not something native to raw Mantine's own
 * `TimelineItem`. Forge's own `lineVariant` was removed from `TimelineItemData` entirely
 * (2026-08, see common/Timeline.ts) rather than kept as a documented drop: the real
 * `TimelineItem_2` type explicitly `Omit<TimelineItemProps_2, "radius" | "color" |
 * "lineVariant">`s it out structurally (no `overStyled` escape hatch brings it back), even
 * though upstream Mantine's own `TimelineItem` has an identically-shaped `lineVariant` prop —
 * only solid lines are supported, styled via CSS.
 *
 * `active`/`align` are real, matching root fields, passed through unchanged. Forge's root
 * `children` prop is dropped: nothing in the app passes raw JSX children to `Timeline` (every
 * call site drives it through `items`), and now that `items` composes the real `Timeline.Item`
 * children, there's nothing left for a raw `children` override to usefully do.
 *
 * `className`/`style` aren't forwarded: the real Timeline is gated by `RecursicaOverStyled` and
 * ignores both unless the caller opts in with `overStyled: true` — which the `mantine` escape
 * hatch can still do (`mantine={{ overStyled: true, style: {...} }}`).
 */

import React from 'react'
import {
  Timeline as MantineTimeline,
  TimelineItem as MantineTimelineItem,
} from '@recursica/adapter-mantine-v8'
import type { TimelineProps } from '../../common/Timeline'
import type { AssertWired } from '../../common/wiringCheck'

export default React.forwardRef<HTMLDivElement, TimelineProps>(function Timeline(
  { active, align = 'left', items = [], mantine },
  ref,
) {
  return (
    <MantineTimeline ref={ref} active={active} align={align} {...mantine}>
      {items.map((item, index) => (
        <MantineTimelineItem
          // eslint-disable-next-line @eslint-react/no-array-index-key -- items carry no id; position is their identity
          key={index}
          title={item.title}
          bullet={item.bullet}
          timestamp={item.timestamp}
        >
          {item.description}
        </MantineTimelineItem>
      ))}
    </MantineTimeline>
  )
})

// `items` is composed into `Timeline.Item` children above, not forwarded raw. `children` is
// dropped per the comment above (no call site relies on it, and `items` now drives
// composition). `className`/`style` are dropped per the `RecursicaOverStyled` note above.
type _Wiring = AssertWired<
  TimelineProps,
  typeof MantineTimeline,
  'items' | 'children' | 'layer' | 'className' | 'style' | 'mantine'
>
void (true satisfies _Wiring)
