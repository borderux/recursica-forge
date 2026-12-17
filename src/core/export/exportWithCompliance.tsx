/**
 * Export modals
 *
 * The compliance, validation, selection and GitHub modals driven by useJsonExport.
 */

import { checkAACompliance } from './aaComplianceCheck'
import { ComplianceModal } from './ComplianceModal'
import { ExportSelectionModal } from './ExportSelectionModal'
import { ValidationErrorModal, ValidationError } from './ValidationErrorModal'
import { GitHubExportModal } from './GitHubExportModal'

export function ExportComplianceModal({
  show,
  issues,
  onAcknowledge,
  onCancel,
}: {
  show: boolean
  issues: ReturnType<typeof checkAACompliance>
  onAcknowledge: () => void
  onCancel: () => void
}) {
  if (!show) return null

  return <ComplianceModal issues={issues} onAcknowledge={onAcknowledge} onCancel={onCancel} />
}

export function ExportValidationErrorModal({
  show,
  errors,
  onClose,
}: {
  show: boolean
  errors: ValidationError[]
  onClose: () => void
}) {
  return <ValidationErrorModal show={show} errors={errors} onClose={onClose} />
}

export function ExportSelectionModalWrapper({
  show,
  onConfirm,
  onCancel,
  onExportToGithub,
}: {
  show: boolean
  onConfirm: (files: {
    tokens: boolean
    brand: boolean
    uikit: boolean
    manifest: boolean
    cssSpecific: boolean
    cssScoped: boolean
  }) => void
  onCancel: () => void
  onExportToGithub?: (files: {
    tokens: boolean
    brand: boolean
    uikit: boolean
    manifest: boolean
    css: boolean
  }) => void
}) {
  return (
    <ExportSelectionModal
      show={show}
      onExport={onConfirm}
      onCancel={onCancel}
      onExportToGithub={onExportToGithub}
    />
  )
}

export function GitHubExportModalWrapper({
  show,
  selectedFiles,
  onCancel,
  onSuccess,
}: {
  show: boolean
  selectedFiles: {
    tokens: boolean
    brand: boolean
    uikit: boolean
    manifest: boolean
    css: boolean
  } | null
  onCancel: () => void
  onSuccess: () => void
}) {
  if (!show || !selectedFiles) return null
  return (
    <GitHubExportModal
      show={show}
      selectedFiles={selectedFiles}
      onCancel={onCancel}
      onSuccess={onSuccess}
    />
  )
}
