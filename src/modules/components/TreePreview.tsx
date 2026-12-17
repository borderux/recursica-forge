import { useState } from 'react'
import { Tree, type TreeProps } from '../../components/adapters/Tree'
import type { ComponentLayer } from '../../components/registry/types'

export function TreePreview({
  data,
  layer,
  forceHover,
}: {
  data: TreeProps['data']
  layer: ComponentLayer
  forceHover?: boolean
}) {
  const [selected, setSelected] = useState<string[]>([])
  return (
    <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-start' }}>
      <Tree
        data={data}
        layer={layer}
        style={{ width: '100%' }}
        selected={selected}
        onSelect={setSelected}
        forceHover={forceHover}
      />
    </div>
  )
}
