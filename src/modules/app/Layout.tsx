/**
 * Layout
 *
 * Renders the Mantine shell and hosts the routed pages inside it.
 */
import { Suspense, lazy } from 'react'
import { Outlet } from 'react-router-dom'
import ColorTokenPicker from '../pickers/ColorTokenPicker'
import { GlobalRefModalProvider } from '../toolbar/modals/GlobalRefModalProvider'
import { OnToneModalProvider } from '../toolbar/modals/OnToneModalProvider'
import PaletteSwatchPicker from '../pickers/PaletteSwatchPicker'
import { useUndoRedoKeyboard } from '../../hooks/useUndoRedoKeyboard'

// Create lazy components outside the component to avoid context timing issues
const MantineShell = lazy(() => import('./shells/MantineShell'))

export function Layout() {
  useUndoRedoKeyboard()

  return (
    <Suspense fallback={<span />}>
      <MantineShell>
        <Suspense fallback={<span />}>
          <Outlet />
        </Suspense>
      </MantineShell>
      <ColorTokenPicker />
      <PaletteSwatchPicker />
      <GlobalRefModalProvider />
      <OnToneModalProvider />
    </Suspense>
  )
}
