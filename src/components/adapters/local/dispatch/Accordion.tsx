/**
 * Accordion Component Adapter
 *
 * Unified Accordion component that renders the appropriate library implementation
 * based on the current UI kit selection.
 */

import { Suspense, useMemo, useRef, useState, useEffect } from 'react'
import { useComponent } from '../../../hooks/useComponent'
import type { ComponentLayer, LibrarySpecificProps } from '../../../registry/types'

export type AccordionItem = {
  id: string
  title: React.ReactNode
  content: React.ReactNode
  icon?: React.ComponentType<{
    className?: string
    size?: number
    style?: React.CSSProperties
  }> | null
  open?: boolean
  defaultOpen?: boolean
  divider?: boolean
  disabled?: boolean
}

export type AccordionProps = {
  items: AccordionItem[]
  layer?: ComponentLayer
  allowMultiple?: boolean
  elevation?: string
  onToggle?: (id: string, open: boolean) => void
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps

type AccordionLibraryProps = {
  items: AccordionItem[]
  layer?: ComponentLayer
  allowMultiple: boolean
  elevation?: string
  openItems: string[]
  onOpenItemsChange: (openItems: string[]) => void
  onItemToggle: (id: string, open: boolean) => void
  className?: string
  style?: React.CSSProperties
} & LibrarySpecificProps

export function Accordion({
  items,
  layer = 'layer-0',
  allowMultiple = false,
  elevation,
  onToggle,
  className,
  style,
  mantine,
}: AccordionProps) {
  const Component = useComponent('Accordion')

  const isControlled = useMemo(() => items.some((item) => item.open !== undefined), [items])
  const controlledOpenItems = useMemo(
    () => items.filter((item) => item.open).map((item) => item.id),
    [items],
  )

  const [internalOpenItems, setInternalOpenItems] = useState<string[]>(() =>
    items.filter((item) => item.defaultOpen || item.open).map((item) => item.id),
  )

  // Open items that no longer exist are dropped on read
  const openItems = useMemo(
    () =>
      isControlled
        ? controlledOpenItems
        : internalOpenItems.filter((id) => items.some((item) => item.id === id)),
    [isControlled, controlledOpenItems, internalOpenItems, items],
  )
  const prevOpenItemsRef = useRef<string[]>(openItems)

  useEffect(() => {
    prevOpenItemsRef.current = openItems
  }, [openItems])

  const normalizeOpenItems = (nextOpenItems: string[]) => {
    const unique = Array.from(new Set(nextOpenItems)).filter((id) =>
      items.some((item) => item.id === id),
    )
    return allowMultiple ? unique : unique.slice(0, 1)
  }

  const applyOpenItems = (nextOpenItems: string[]) => {
    const normalized = normalizeOpenItems(nextOpenItems)
    const prev = prevOpenItemsRef.current

    if (!isControlled) {
      setInternalOpenItems(normalized)
    }

    if (onToggle) {
      const prevSet = new Set(prev)
      const nextSet = new Set(normalized)
      const allIds = new Set([...prevSet, ...nextSet])
      allIds.forEach((id) => {
        const wasOpen = prevSet.has(id)
        const isOpen = nextSet.has(id)
        if (wasOpen !== isOpen) {
          onToggle(id, isOpen)
        }
      })
    }
  }

  const handleItemToggle = (id: string, open: boolean) => {
    if (open) {
      const next = allowMultiple ? [...openItems, id] : [id]
      applyOpenItems(next)
    } else {
      const next = openItems.filter((itemId) => itemId !== id)
      applyOpenItems(next)
    }
  }

  const handleOpenItemsChange = (nextOpenItems: string[]) => {
    applyOpenItems(nextOpenItems)
  }

  const libraryProps: AccordionLibraryProps = {
    items,
    layer,
    allowMultiple,
    elevation,
    openItems,
    onOpenItemsChange: handleOpenItemsChange,
    onItemToggle: handleItemToggle,
    className,
    style,
    mantine,
  }

  return (
    <Suspense fallback={<span />}>
      <Component {...libraryProps} />
    </Suspense>
  )
}
