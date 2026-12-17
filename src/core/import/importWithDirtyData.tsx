/**
 * Import with Dirty Data Detection
 *
 * The dirty-data and error modals driven by useJsonImport.
 */

import { DirtyDataModal } from './DirtyDataModal'
import { ImportValidationErrorModal } from './ImportValidationErrorModal'

export function ImportDirtyDataModal({
  show,
  filesToImport,
  onAcknowledge,
  onCancel,
}: {
  show: boolean
  filesToImport: string[]
  onAcknowledge: () => void
  onCancel: () => void
}) {
  if (!show) return null

  return (
    <DirtyDataModal
      filesToImport={filesToImport}
      onAcknowledge={onAcknowledge}
      onCancel={onCancel}
    />
  )
}

export function ImportErrorModal({
  show,
  missingNodes,
  onAcknowledge,
}: {
  show: boolean
  missingNodes: string[]
  onAcknowledge: () => void
}) {
  if (!show) return null

  return <ImportValidationErrorModal missingNodes={missingNodes} onAcknowledge={onAcknowledge} />
}
