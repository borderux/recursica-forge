/**
 * Export with Validation and AA Compliance Check
 *
 * Wrapper component that validates JSON/CSS and checks AA compliance before allowing export.
 * Flow: Validate → Check AA Compliance → Show Export Modal
 */

import { useState } from 'react'
import { checkAACompliance } from './aaComplianceCheck'
import { ComplianceModal } from './ComplianceModal'
import { ExportSelectionModal } from './ExportSelectionModal'
import { ValidationErrorModal, ValidationError } from './ValidationErrorModal'
import { downloadJsonFiles } from './jsonExport'
import { exportTokensJson, exportBrandJson, exportUIKitJson } from './jsonExport'
import { exportManifestJson } from './manifestExport'
import {
  validateTokensJson,
  validateBrandJson,
  validateUIKitJson,
  validateReferences,
} from '../utils/validateJsonSchemas'
import { validateCssExport } from './validateCss'
import { GitHubExportModal } from './GitHubExportModal'
import { getVarsStore } from '../store/varsStore'
import type { JsonLike } from '../resolvers/tokens'

export function useJsonExport() {
  const [showSelectionModal, setShowSelectionModal] = useState(false)
  const [showComplianceModal, setShowComplianceModal] = useState(false)
  const [showValidationModal, setShowValidationModal] = useState(false)
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([])
  const [complianceIssues, setComplianceIssues] = useState<ReturnType<typeof checkAACompliance>>([])
  const [pendingExportFiles, setPendingExportFiles] = useState<{
    tokens: boolean
    brand: boolean
    uikit: boolean
    manifest: boolean
    cssSpecific: boolean
    cssScoped: boolean
  } | null>(null)
  const [showGitHubModal, setShowGitHubModal] = useState(false)
  const [githubExportFiles, setGithubExportFiles] = useState<{
    tokens: boolean
    brand: boolean
    uikit: boolean
    manifest: boolean
    css: boolean
  } | null>(null)

  const handleExport = (knownIssueCount?: number) => {
    // Ensure UIKit in-memory JSON reflects any changes persisted in the CSS delta
    // (e.g. toolbar edits made in a previous session, restored via restoreDelta on load).
    getVarsStore().syncUiKitDelta()

    // Step 1: Validate all JSON files and CSS
    const errors: ValidationError[] = []

    // Validate JSON files (always validate all, even if not exporting them)
    try {
      const tokens = exportTokensJson()
      validateTokensJson(tokens as JsonLike)
    } catch (error) {
      errors.push({
        file: 'tokens',
        message: error instanceof Error ? error.message : String(error),
      })
    }

    try {
      const brand = exportBrandJson()
      validateBrandJson(brand as JsonLike)
    } catch (error) {
      errors.push({
        file: 'brand',
        message: error instanceof Error ? error.message : String(error),
      })
    }

    try {
      const uikit = exportUIKitJson()
      validateUIKitJson(uikit as JsonLike)
    } catch (error) {
      errors.push({
        file: 'uikit',
        message: error instanceof Error ? error.message : String(error),
      })
    }

    // Manifest self-validates in exportManifestJson (every extracted path must match its source)
    try {
      exportManifestJson(
        exportTokensJson() as JsonLike,
        exportBrandJson() as JsonLike,
        exportUIKitJson() as JsonLike,
      )
    } catch (error) {
      errors.push({
        file: 'manifest',
        message: error instanceof Error ? error.message : String(error),
      })
    }

    // Cross-validate refs
    try {
      const uikit = exportUIKitJson()
      const brand = exportBrandJson()
      const tokens = exportTokensJson()
      validateReferences(brand as JsonLike, tokens as JsonLike, uikit as JsonLike)
    } catch (error) {
      errors.push({
        file: 'references',
        message: error instanceof Error ? error.message : String(error),
      })
    }

    // Validate CSS files (always validate both)
    const cssErrors = validateCssExport({ specific: true, scoped: true })
    cssErrors.forEach((cssError) => {
      errors.push({
        file: cssError.file === 'specific' ? 'css-specific' : 'css-scoped',
        message: cssError.message,
      })
    })

    // If validation errors, show validation modal
    if (errors.length > 0) {
      setValidationErrors(errors)
      setShowValidationModal(true)
      return
    }

    // Step 2: Check AA compliance — skip if caller already knows there are zero issues
    if (knownIssueCount === 0) {
      setShowSelectionModal(true)
      return
    }

    const issues = checkAACompliance()

    if (issues.length > 0) {
      // Show compliance modal
      setComplianceIssues(issues)
      setShowComplianceModal(true)
    } else {
      // No AA issues, proceed directly to export modal
      setShowSelectionModal(true)
    }
  }

  const handleValidationModalClose = () => {
    setShowValidationModal(false)
    setValidationErrors([])
  }

  const handleSelectionConfirm = (files: {
    tokens: boolean
    brand: boolean
    uikit: boolean
    cssSpecific: boolean
    cssScoped: boolean
  }) => {
    setShowSelectionModal(false)

    // Export files
    downloadJsonFiles(files).catch((error) => {
      setValidationErrors([
        {
          file: 'uikit', // A generic fallback; the error message will have details
          message: error instanceof Error ? error.message : String(error),
        },
      ])
      setShowValidationModal(true)
    })
  }

  const handleSelectionCancel = () => {
    setShowSelectionModal(false)
  }

  const handleAcknowledge = () => {
    setShowComplianceModal(false)
    setComplianceIssues([])
    // After acknowledging AA compliance, show export modal
    setShowSelectionModal(true)
  }

  const handleCancel = () => {
    setShowComplianceModal(false)
    setComplianceIssues([])
  }

  const handleExportToGithub = (files: {
    tokens: boolean
    brand: boolean
    uikit: boolean
    manifest: boolean
    css: boolean
  }) => {
    setShowSelectionModal(false)
    setGithubExportFiles(files)
    setShowGitHubModal(true)
  }

  const handleGitHubExportCancel = () => {
    setShowGitHubModal(false)
    setGithubExportFiles(null)
  }

  const handleGitHubExportSuccess = () => {
    setShowGitHubModal(false)
    setGithubExportFiles(null)
  }

  return {
    handleExport,
    showSelectionModal,
    showComplianceModal,
    showValidationModal,
    showGitHubModal,
    githubExportFiles,
    validationErrors,
    complianceIssues,
    handleSelectionConfirm,
    handleSelectionCancel,
    handleAcknowledge,
    handleCancel,
    handleValidationModalClose,
    handleExportToGithub,
    handleGitHubExportCancel,
    handleGitHubExportSuccess,
  }
}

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
