/**
 * useJsonImport
 *
 * Hook that manages JSON file import with dirty data detection and warning.
 */

import { useState } from 'react'
import {
  detectDirtyData,
  detectJsonFileType,
  importJsonFiles,
  wrapInRoot,
  type ImportFiles,
} from './jsonImport'
import { migrateImportedJson } from './migrateImportedJson'
import { ImportValidationError } from './importHydration'
import {
  validateTokensJson,
  validateBrandJson,
  validateUIKitJson,
} from '../utils/validateJsonSchemas'
import { isJsonObject, parseJson, type JsonObject, type JsonValue } from '../types/json'
import JSZip from 'jszip'
import { EXPORT_FILENAME_MANIFEST } from '../export/EXPORT_FILENAMES'

export function useJsonImport() {
  const [showDirtyModal, setShowDirtyModal] = useState(false)
  const [filesToImport, setFilesToImport] = useState<string[]>([])
  const [pendingImport, setPendingImport] = useState<ImportFiles | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<ImportFiles>({})
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [errorNodes, setErrorNodes] = useState<string[]>([])

  const setSelectedFilesData = (files: ImportFiles) => {
    setSelectedFiles(files)
  }

  const executeImport = (files: ImportFiles, onSuccess?: () => void) => {
    try {
      // Validate the MIGRATED (upgraded) shape, not the raw upload. importJsonFiles upgrades
      // older (1.x) exports to the current structure on import, so validating the raw file
      // here would wrongly reject legitimately-importable older files (e.g. a 1.x brand where
      // `states.hover` is a bare opacity number rather than `{ color, opacity }`).
      const migrateForValidation = (
        file: JsonObject,
        wrapperKey: 'tokens' | 'brand' | 'ui-kit',
        fileType: 'tokens' | 'brand' | 'uikit',
      ): JsonObject => migrateImportedJson(wrapInRoot(file, wrapperKey), fileType)
      if (files.tokens) {
        validateTokensJson(migrateForValidation(files.tokens, 'tokens', 'tokens'))
      }
      if (files.brand) {
        validateBrandJson(migrateForValidation(files.brand, 'brand', 'brand'))
      }
      if (files.uikit) {
        validateUIKitJson(migrateForValidation(files.uikit, 'ui-kit', 'uikit'))
      }

      // Determine which files are being imported
      const fileNames: string[] = []
      if (files.tokens) fileNames.push('recursica_tokens.json')
      if (files.brand) fileNames.push('recursica_brand.json')
      if (files.uikit) fileNames.push('recursica_ui-kit.json')

      // Check for dirty data
      const hasDirtyData = detectDirtyData()

      if (hasDirtyData && fileNames.length > 0) {
        // Show warning modal
        setFilesToImport(fileNames)
        setPendingImport(files)
        setShowDirtyModal(true)
      } else {
        // No dirty data, proceed with import
        importJsonFiles(files)
        if (onSuccess) onSuccess()
      }
    } catch (error) {
      if (error instanceof ImportValidationError) {
        setErrorNodes(error.missingNodes)
        setShowErrorModal(true)
      } else {
        alert(`Import failed: ${error instanceof Error ? error.message : 'Invalid JSON file(s)'}`)
      }
    }
  }

  const handleImport = (onSuccess?: () => void) => {
    executeImport(selectedFiles, () => {
      if (onSuccess) onSuccess()
    })
  }

  const handleAcknowledge = (onSuccess?: () => void) => {
    setShowDirtyModal(false)
    if (pendingImport) {
      try {
        importJsonFiles(pendingImport)
        setPendingImport(null)
        if (onSuccess) onSuccess()
      } catch (error) {
        if (error instanceof ImportValidationError) {
          setErrorNodes(error.missingNodes)
          setShowErrorModal(true)
        } else {
          alert(`Import failed: ${error instanceof Error ? error.message : 'Invalid JSON file(s)'}`)
        }
      }
    }
  }

  const handleCancel = () => {
    setShowDirtyModal(false)
    setShowErrorModal(false)
    setPendingImport(null)
    setFilesToImport([])
  }

  const clearSelectedFiles = () => {
    setSelectedFiles({})
  }

  return {
    selectedFiles,
    setSelectedFiles: setSelectedFilesData,
    handleImport,
    showDirtyModal,
    showErrorModal,
    errorNodes,
    filesToImport,
    handleAcknowledge,
    handleCancel,
    clearSelectedFiles,
  }
}

/** The manifest ships with every export but is never imported: it repeats paths from the other
 *  three files, so detecting its type would replace the real brand or ui-kit file with it. */
const isManifest = (fileName: string) => fileName.split('/').pop() === EXPORT_FILENAME_MANIFEST

/**
 * Processes uploaded files and detects their types.
 * Supports individual .json files and .zip archives containing json files.
 */
export async function processUploadedFilesAsync(files: FileList | null): Promise<ImportFiles> {
  const result: ImportFiles = {}

  if (!files || files.length === 0) return result

  const processJson = (json: JsonValue) => {
    if (!isJsonObject(json)) return
    const fileType = detectJsonFileType(json)
    if (fileType === 'tokens') result.tokens = json
    else if (fileType === 'brand') result.brand = json
    else if (fileType === 'uikit') result.uikit = json
  }

  const promises = Array.from(files).map(async (file) => {
    try {
      if (file.name.endsWith('.zip') || file.type === 'application/zip') {
        // Extract JSON files from the zip archive
        const zip = await JSZip.loadAsync(file)
        const jsonPromises = Object.values(zip.files)
          .filter((entry) => !entry.dir && entry.name.endsWith('.json') && !isManifest(entry.name))
          .map(async (entry) => {
            try {
              const text = await entry.async('text')
              processJson(parseJson(text))
            } catch {
              /* skip malformed entries */
            }
          })
        await Promise.all(jsonPromises)
      } else if (!isManifest(file.name)) {
        const text = await file.text()
        processJson(parseJson(text))
      }
    } catch {
      // Skip malformed files
    }
  })

  await Promise.all(promises)
  return result
}
