import type { ComponentLayer } from '../../components/registry/types'
import { LAYERS } from '../../core/uikit/expandLayers'

/** Whether `value` names one of the four component layers (`layer-0` … `layer-3`). */
export function isComponentLayer(value: string): value is ComponentLayer {
  return LAYERS.some((layer) => layer === value)
}
