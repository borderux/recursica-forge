/**
 * Component Registry
 *
 * Central registry for component implementations across different UI libraries.
 * Components are lazy-loaded per library to optimize bundle size.
 */

import { lazy, type ComponentType } from 'react'
import type { AdapterKey, ComponentName } from './types'

/**
 * A registered implementation, as the registry hands it out. Each implementation declares its
 * own component's props; the registry holds them all under one type that takes the props
 * `useComponent` passes through: an open record of Forge props plus `ref`.
 */
export type AdapterComponent = ComponentType<Record<string, unknown>>

/** Loads a module whose default export is a component implementation. */
type ComponentLoader = () => Promise<{ default: unknown }>

// Registry maps: kit -> componentName -> Component Loader
const registries: Record<AdapterKey, Partial<Record<ComponentName, ComponentLoader>>> = {
  mantine: {},
  local: {},
}

// Cache for lazy-loaded components
const lazyComponentCache: Record<string, AdapterComponent> = {}

function isAdapterComponent(value: unknown): value is AdapterComponent {
  // Function and class components are functions; forwardRef/memo/lazy components are objects
  // tagged with React's `$$typeof`.
  return (
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && '$$typeof' in value)
  )
}

/** The default export of a loaded module, which must be a component. */
async function loadComponent(
  loader: ComponentLoader,
  kit: AdapterKey,
  componentName: ComponentName,
): Promise<{ default: AdapterComponent }> {
  const module = await loader()
  if (!isAdapterComponent(module.default)) {
    throw new Error(`The ${kit} module for ${componentName} does not export a component`)
  }
  return { default: module.default }
}

/**
 * Registers a component implementation for a specific UI kit
 */
export function registerComponent(
  kit: AdapterKey,
  componentName: ComponentName,
  loader: ComponentLoader,
) {
  registries[kit][componentName] = loader
}

/**
 * Gets a lazy-loaded component implementation for the current UI kit
 * Returns null if component is not available for that kit
 */
export function getComponent(
  kit: AdapterKey,
  componentName: ComponentName,
): AdapterComponent | null {
  const cacheKey = `${kit}-${componentName}`

  // Check cache first
  if (lazyComponentCache[cacheKey]) {
    return lazyComponentCache[cacheKey]
  }

  // Check if component is registered
  const loader = registries[kit]?.[componentName]
  if (!loader) {
    return null
  }

  // Create lazy component and cache it
  try {
    const LazyComponent = lazy(() => loadComponent(loader, kit, componentName))
    lazyComponentCache[cacheKey] = LazyComponent
    return LazyComponent
  } catch (error) {
    console.error(`Failed to load component ${componentName} for ${kit}:`, error)
    return null
  }
}

/**
 * Preloads a component for a specific kit
 */
export async function preloadComponent(
  kit: AdapterKey,
  componentName: ComponentName,
): Promise<void> {
  const cacheKey = `${kit}-${componentName}`
  if (lazyComponentCache[cacheKey]) {
    return
  }

  const loader = registries[kit]?.[componentName]
  if (!loader) {
    return
  }

  try {
    const module = await loadComponent(loader, kit, componentName)
    // Cache the default export directly
    lazyComponentCache[cacheKey] = module.default
  } catch (error) {
    console.error(`Failed to preload component ${componentName} for ${kit}:`, error)
  }
}
