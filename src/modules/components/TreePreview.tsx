import { useState } from 'react'
import { Tree } from '../../components/adapters/Tree'

export function TreePreview({
  data,
  layer,
  forceHover,
}: {
  data: any
  layer: any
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
