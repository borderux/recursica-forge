/**
 * Toast Component Adapter
 *
 * Unified Toast component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import React, { Suspense, useState, useEffect, useMemo } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import { buildComponentCssVarPath } from '../../../utils/cssVarNames'
import { parseElevationValue } from '../../../utils/brandCssVars'
import { useThemeMode } from '../../../../modules/theme/ThemeModeContext'
import { readCssVar } from '../../../../core/css/readCssVar'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type ToastProps = {
  children?: React.ReactNode
  variant?: 'default' | 'success' | 'error'
  layer?: ComponentLayer
  elevation?: string
  className?: string
  style?: React.CSSProperties
  icon?: React.ReactNode
  onClose?: () => void
  action?: React.ReactNode
} & LibrarySpecificProps

function readElevation(elevationVar: string) {
  const value = readCssVar(elevationVar)
  return value ? parseElevationValue(value) : undefined
}

export function Toast({
  children,
  variant = 'default',
  layer = 'layer-0',
  elevation,
  className,
  style,
  icon,
  onClose,
  action,
  mantine,
}: ToastProps) {
  const Component = useComponent('Toast')
  const { mode } = useThemeMode()

  const elevationVar = useMemo(() => {
    return buildComponentCssVarPath('Toast', 'properties', 'elevation', mode)
  }, [mode])

  const [elevationFromVar, setElevationFromVar] = useState(() => readElevation(elevationVar))

  // Re-read elevation when elevationVar changes
  const [prevElevationVar, setPrevElevationVar] = useState(elevationVar)
  if (elevationVar !== prevElevationVar) {
    setPrevElevationVar(elevationVar)
    setElevationFromVar(readElevation(elevationVar))
  }

  useEffect(() => {
    const handleCssVarUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ cssVars?: string[] } | null>).detail
      if (!detail?.cssVars || detail.cssVars.includes(elevationVar)) {
        setElevationFromVar(readElevation(elevationVar))
      }
    }
    const observer = new MutationObserver(() => {
      setElevationFromVar(readElevation(elevationVar))
    })
    window.addEventListener('cssVarsUpdated', handleCssVarUpdate)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
    return () => {
      window.removeEventListener('cssVarsUpdated', handleCssVarUpdate)
      observer.disconnect()
    }
  }, [elevationVar, mode])

  const componentElevation = elevation ?? elevationFromVar ?? undefined

  const libraryProps = mapToastProps({
    variant,
    layer,
    elevation: componentElevation,
    className,
    style,
    icon,
    onClose,
    action,
    mantine,
  })

  return (
    <Suspense fallback={<span />}>
      <Component {...libraryProps}>{children}</Component>
    </Suspense>
  )
}

function mapToastProps(
  props: ToastProps & { elevation?: string },
): ToastProps & { elevation?: string } {
  const { mantine, ...rest } = props
  return {
    ...rest,
    ...(mantine && { mantine }),
  }
}
