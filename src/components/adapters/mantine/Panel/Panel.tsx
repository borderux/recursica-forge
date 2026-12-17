/**
 * Mantine Panel Adapter
 *
 * @recursica/adapter-mantine-v8's Panel is a Mantine Drawer: it has an `opened` flag and renders
 * display:none while closed, and its footer is a composed `Panel.Footer` child rather than a
 * `footer` prop (Mantine's Drawer has no footer concept at all). This wrapper is the one place
 * that bridges Forge's always-mounted, prop-driven Panel onto that shape.
 *
 * Forge's Panel was an always-rendered edge panel whose visibility came from *mounting* it, so
 * callers that pass no `isOpen` at all (e.g. TypeStylePanel) expect it to simply show up.
 * Defaulting `opened` to true preserves that mount-to-show contract while still letting anyone
 * who does control `isOpen` drive it explicitly.
 *
 * `width` has no upstream equivalent — RecursicaPanelProps omits `size`/`styles`/`classNames`/
 * `style` from Mantine's Drawer props, so panel width is token-only — and is deliberately not forwarded
 *
 * `overlay` (Forge's "fixed, full-viewport-height panel" toggle) also has no upstream
 * equivalent: the real Panel is always a Mantine Drawer, which is inherently a fixed-position
 * overlay with a backdrop — there is no non-overlay/always-visible edge-panel mode to switch
 * to, so the flag is silently unread rather than half-honored.
 */

import React from 'react'
import { Panel as MantinePanel, PanelFooter } from '@recursica/adapter-mantine-v8'
import type { PanelAdapterProps } from '../../common/Panel'
import type { AssertWired } from '../../common/wiringCheck'

export default function Panel({
  children,
  title,
  footer,
  position = 'right',
  isOpen,
  onClose,
  zIndex,
  mantine,
}: PanelAdapterProps) {
  const content = (
    <>
      {children}
      {footer && <PanelFooter>{footer}</PanelFooter>}
    </>
  )
  // `zIndex` is one of the adapter's blocked styling keys: its runtime filter drops it unless
  // `overStyled` is set, so the flag is turned on exactly when a `zIndex` is provided.
  return zIndex !== undefined ? (
    <MantinePanel
      overStyled
      title={title}
      placement={position}
      opened={isOpen ?? true}
      onClose={onClose ?? (() => {})}
      zIndex={zIndex}
      {...mantine}
    >
      {content}
    </MantinePanel>
  ) : (
    <MantinePanel
      title={title}
      placement={position}
      opened={isOpen ?? true}
      onClose={onClose ?? (() => {})}
      {...mantine}
    >
      {content}
    </MantinePanel>
  )
}

// `footer` is composed into `Panel.Footer` above, not forwarded raw. `isOpen`/`onClose` are
// excluded: each carries a real value transformation (a default fallback), not a straight
// rename, so the literal attributes above are what actually get checked. `width` and
// `overlay` are excluded with no rename: real Panel is always a Mantine Drawer (inherently a
// fixed-position overlay with backdrop), so there's no non-overlay/always-visible mode to
// toggle, and width stays token-only. `layer`/`elevation` never arrive (stripped by
// FORGE_ONLY_PROPS before this wrapper runs). `className`/`style` aren't forwarded — see the
// header comment. `zIndex` is wired above (the `overStyled` branch) and still type-checks here:
// it is a key of both halves of the real `RecursicaOverStyled` union.
type _Wiring = AssertWired<
  PanelAdapterProps,
  typeof MantinePanel,
  | 'footer'
  | 'isOpen'
  | 'onClose'
  | 'width'
  | 'overlay'
  | 'layer'
  | 'elevation'
  | 'className'
  | 'style'
  | 'mantine',
  { position: 'placement' }
>
void (true satisfies _Wiring)
