/**
 * Mantine Stepper Adapter
 *
 * @recursica/adapter-mantine-v8's Stepper is a COMPOSITION api: it renders `Stepper.Step` children,
 * each carrying its own label/description/icon, rather than accepting Forge's data-driven
 * `steps` array directly. This wrapper is the one place that bridges the two.
 *
 * `active`, `onStepClick`, `orientation` and `size` are all real, matching fields on the real
 * root (`RecursicaStepperProps.size` covers `'small' | 'large'` exactly; the rest come straight
 * from Mantine's own `StepperProps`), so they're passed through unchanged.
 *
 * Forge's root `children` prop is dropped: nothing in the app passes raw JSX children to
 * `Stepper` (every call site drives it through `steps`), and now that `steps` composes the real
 * `Stepper.Step` children, there's nothing left for a raw `children` override to usefully do.
 *
 * `className`/`style` aren't forwarded: the real Stepper is gated by `RecursicaOverStyled` and
 * ignores both unless the caller opts in with `overStyled: true` — which the `mantine` escape
 * hatch can still do (`mantine={{ overStyled: true, style: {...} }}`).
 */

import React from 'react'
import { Stepper as MantineStepper } from '@recursica/adapter-mantine-v8'
import type { StepperProps } from '../../common/Stepper'
import type { AssertWired } from '../../common/wiringCheck'

export default React.forwardRef<HTMLDivElement, StepperProps>(function Stepper(
  { active, onStepClick, orientation = 'horizontal', size = 'large', steps = [], mantine },
  ref,
) {
  return (
    <MantineStepper
      active={active}
      onStepClick={onStepClick}
      orientation={orientation}
      size={size}
      {...mantine}
      ref={ref}
    >
      {steps.map((step, index) => (
        <MantineStepper.Step
          // eslint-disable-next-line @eslint-react/no-array-index-key -- items carry no id; position is their identity
          key={index}
          label={step.label}
          description={step.description}
          icon={step.icon}
          loading={step.loading}
          allowStepSelect={step.allowStepSelect}
        />
      ))}
    </MantineStepper>
  )
})

// `steps` is composed into `Stepper.Step` children above, not forwarded raw. `children` is
// dropped per the comment above (no call site relies on it, and `steps` now drives composition).
// `className`/`style` are dropped per the `RecursicaOverStyled` note above.
type _Wiring = AssertWired<
  StepperProps,
  typeof MantineStepper,
  'steps' | 'children' | 'layer' | 'className' | 'style' | 'mantine'
>
void (true satisfies _Wiring)
