/**
 * Mantine Toast Adapter
 *
 * Not a 1:1 pass-through: the real component is Mantine's `Notification` (confirmed via
 * @recursica/adapter-mantine-v8's `Omit<NotificationProps, "color" | "radius" | "variant" |
 * "loading"> & RecursicaToastProps`), which does have real, matching `icon`, `onClose` and
 * `children` slots, plus a Recursica-specific `variant` and an `action` slot (from 1.10.0) that
 * renders after the message and before the close button — those are wired below as literal
 * attributes rather than a spread.
 */

import React from 'react'
import { Toast as MantineToast } from '@recursica/adapter-mantine-v8'
import type { ToastProps } from '../../common/Toast'
import type { AssertWired } from '../../common/wiringCheck'

export default React.forwardRef<HTMLDivElement, ToastProps>(function Toast(
  { children, variant, icon, action, onClose, mantine },
  ref,
) {
  return (
    <MantineToast
      ref={ref}
      variant={variant}
      icon={icon}
      action={action}
      onClose={onClose}
      {...mantine}
    >
      {children}
    </MantineToast>
  )
})

// Compile-time only — fails the build the moment ToastProps declares a prop with no real,
// type-compatible home on the real Toast.
type _Wiring = AssertWired<
  ToastProps,
  typeof MantineToast,
  'layer' | 'elevation' | 'mantine' | 'className' | 'style'
>
void (true satisfies _Wiring)
