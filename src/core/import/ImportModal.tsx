/**
 * Import Modal Component
 *
 * Multi-step modal for importing files locally or from GitHub.
 */

import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from '../../components/adapters/Modal'
import { Button } from '../../components/adapters/Button'
import { FileUpload } from '../../components/adapters/FileUpload'
import type { FileUploadItem } from '../../components/adapters/FileUpload'
import { SegmentedControl } from '../../components/adapters/SegmentedControl'
import { Dropdown } from '../../components/adapters/Dropdown'
import type { DropdownItem } from '../../components/adapters/Dropdown'
import {
  getStoredAuth,
  clearAuth,
  getAuthenticatedUser,
  getUserRepositories,
  getFileContent,
  SANDBOX_ENTRY,
  isSandboxRepo,
  type GitHubUser,
  type RepositoryOption,
} from '../export/githubService'
import { startGitHubOAuth } from '../export/githubOAuth'
import { iconNameToReactComponent } from '../../modules/components/iconUtils'
import {
  EXPORT_FILENAME_TOKENS,
  EXPORT_FILENAME_BRAND,
  EXPORT_FILENAME_UIKIT,
} from '../export/EXPORT_FILENAMES'
import { detectJsonFileType, type ImportFiles } from './jsonImport'
import { getJsonPath, isJsonObject, parseJson } from '../types/json'
import { getVarsStore } from '../store/varsStore'

const IMPORT_MODE_STORAGE_KEY = 'recursica_import_preferredMode'

type ImportMode = 'local' | 'github' | 'test-files'
type GitHubStep = 'auth' | 'repositories' | 'fetch-files'

const devTestFilesMap = import.meta.env.DEV
  ? import.meta.glob('../../components/test-exports/*.json')
  : {}

function toSentenceCase(filename: string) {
  const base = filename.replace(/\.json$/, '')
  const spaced = base
    .replace(/([A-Z])/g, ' $1')
    .replace(/[-_]/g, ' ')
    .trim()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase()
}

/** The fixture to load on open when the stored import mode is test-files (dev only). */
function getInitialTestFile(storedMode: ImportMode): string | undefined {
  if (storedMode !== 'test-files' || !import.meta.env.DEV) return undefined
  return Object.keys(devTestFilesMap).sort()[0]
}

interface ImportModalProps {
  show: boolean
  onClose: () => void
  onFileSelect: (files: FileList | null) => void
  onGithubFilesFetched: (importFiles: ImportFiles, fileNames: string[]) => void
  selectedFileNames: string[]
  onImportClick: () => void
  onClearFiles: () => void
}

export function ImportModal({
  show,
  onClose,
  onFileSelect,
  onGithubFilesFetched,
  selectedFileNames,
  onImportClick,
  onClearFiles,
}: ImportModalProps) {
  const [mode, setMode] = useState<ImportMode>('local')

  // Local state
  const [uploadedFiles, setUploadedFiles] = useState<FileUploadItem[]>([])

  // GitHub state
  const [githubStep, setGithubStep] = useState<GitHubStep>('auth')
  const [token, setToken] = useState('')
  const [user, setUser] = useState<GitHubUser | null>(null)
  const [repositories, setRepositories] = useState<RepositoryOption[]>([])
  const [selectedRepo, setSelectedRepo] = useState<RepositoryOption | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedTestFile, setSelectedTestFile] = useState<string>('')

  const navigate = useNavigate()

  // Loads a test fixture; callers set the loading state before calling it.
  const loadTestFile = (path: string) =>
    devTestFilesMap[path]()
      .then((module) => {
        if (!isJsonObject(module)) throw new Error(`${path} did not load as a module`)
        const partial = module.default || module

        // Shallow-merge focal components from the partial over the current uikit state.
        // This reconstitutes a complete ui-kit so the import pipeline receives a valid full file.
        const currentUikit = getVarsStore().getState().uikit
        const currentComponents = getJsonPath(currentUikit, ['ui-kit', 'components'])
        const partialComponents = getJsonPath(partial, ['ui-kit', 'components'])

        const merged = {
          'ui-kit': {
            ...(isJsonObject(currentUikit['ui-kit']) ? currentUikit['ui-kit'] : {}),
            components: {
              ...(isJsonObject(currentComponents) ? currentComponents : {}),
              ...(isJsonObject(partialComponents) ? partialComponents : {}),
            },
          },
        }

        onGithubFilesFetched({ uikit: merged }, [path.split('/').pop() || ''])
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => setLoading(false))

  const handleTestFileSelect = (path: string) => {
    setSelectedTestFile(path)
    setLoading(true)
    setError(null)
    onClearFiles()
    void loadTestFile(path)
  }

  // Initialization: reset state each time the modal opens or closes
  const [prevShow, setPrevShow] = useState(false)
  if (show !== prevShow) {
    setPrevShow(show)
    if (show) {
      const storedMode = localStorage.getItem(IMPORT_MODE_STORAGE_KEY) as ImportMode
      if (storedMode === 'local' || storedMode === 'github' || storedMode === 'test-files') {
        setMode(storedMode)
        const initialTestFile = getInitialTestFile(storedMode)
        if (initialTestFile) {
          setSelectedTestFile(initialTestFile)
          setLoading(true)
        }
      }

      setGithubStep('auth')
      setUser(null)
      setRepositories([])
      setSelectedRepo(null)
      setError(null)

      const storedAuth = getStoredAuth()
      if (storedAuth) {
        setToken(storedAuth.accessToken)
        setLoading(true)
      }
    } else {
      setUploadedFiles([])
    }
  }

  // GitHub Logic
  const validateAndLoadUser = (authToken: string) =>
    getAuthenticatedUser(authToken)
      .then((userData) => {
        setUser(userData)
        setGithubStep('repositories')
        return loadRepositories(authToken)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to validate token')
        clearAuth()
        setToken('')
        setGithubStep('auth')
      })
      .finally(() => setLoading(false))

  const loadRepositories = async (authToken: string) => {
    setLoading(true)
    setError(null)
    try {
      const repos = await getUserRepositories(authToken)
      const sorted = [...repos].sort((a, b) => a.full_name.localeCompare(b.full_name))
      setRepositories([SANDBOX_ENTRY, ...sorted])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load repositories')
    } finally {
      setLoading(false)
    }
  }

  // Load the stored test fixture and validate stored auth when the modal opens. The handler is
  // refreshed every render so the open effect, keyed on `show` alone, calls the latest props.
  const handleOpenRef = useRef(() => {})
  useLayoutEffect(() => {
    handleOpenRef.current = () => {
      const initialTestFile = getInitialTestFile(
        localStorage.getItem(IMPORT_MODE_STORAGE_KEY) as ImportMode,
      )
      if (initialTestFile) {
        onClearFiles()
        void loadTestFile(initialTestFile)
      }

      const storedAuth = getStoredAuth()
      if (storedAuth) void validateAndLoadUser(storedAuth.accessToken)
    }
  })
  useEffect(() => {
    if (show) handleOpenRef.current()
  }, [show])

  const handleModeChange = (newMode: string) => {
    setMode(newMode as ImportMode)
    localStorage.setItem(IMPORT_MODE_STORAGE_KEY, newMode)
    onClearFiles()
    setUploadedFiles([])
    setError(null)

    if (newMode === 'test-files' && import.meta.env.DEV) {
      const keys = Object.keys(devTestFilesMap).sort()
      if (keys.length > 0) {
        handleTestFileSelect(keys[0])
      }
    }
  }

  const handleAuthLogin = async () => {
    setLoading(true)
    setError(null)
    try {
      await startGitHubOAuth()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate authentication')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    clearAuth()
    setToken('')
    setUser(null)
    setRepositories([])
    setSelectedRepo(null)
    setGithubStep('auth')
    setError(null)
    onClearFiles()
  }

  const handleRepoSelect = async (repo: RepositoryOption) => {
    setSelectedRepo(repo)
    setGithubStep('fetch-files')
    setLoading(true)
    setError(null)
    onClearFiles()

    try {
      const authToken = token || getStoredAuth()?.accessToken
      if (!authToken) throw new Error('No authentication token available')

      const fileNamesToTry = [
        EXPORT_FILENAME_TOKENS,
        'tokens.json',
        EXPORT_FILENAME_BRAND,
        'brand.json',
        EXPORT_FILENAME_UIKIT,
        'uikit.json',
      ]

      const owner = repo.owner.login
      const repoName = repo.name
      const branch = repo.default_branch

      const importFiles: ImportFiles = {}
      const foundNames: string[] = []

      for (const fileName of fileNamesToTry) {
        const content = await getFileContent(authToken, owner, repoName, fileName, branch)
        if (content === null) continue
        const json = parseJson(content)
        const type = isJsonObject(json) ? detectJsonFileType(json) : null
        if (!isJsonObject(json) || !type) {
          throw new Error(`${fileName} is not a Recursica tokens, brand or ui-kit file`)
        }
        if (!importFiles[type]) {
          importFiles[type] = json
          foundNames.push(fileName)
        }
      }

      if (Object.keys(importFiles).length === 0) {
        setError(`No valid Recursica JSON files found in the root of ${repo.full_name}`)
      } else {
        onGithubFilesFetched(importFiles, foundNames)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch files from repository')
    } finally {
      setLoading(false)
    }
  }

  const handleImport = () => {
    onImportClick()
    if (mode === 'test-files' && selectedTestFile) {
      const baseName = selectedTestFile.split('/').pop()?.replace('.json', '') || ''
      // Override map for filenames whose kebab conversion doesn't match the route slug
      const filenameSlugOverrides: Record<string, string> = {
        hoverCardPopover: 'hover-card',
        switch: 'switch-group',
      }
      const slug =
        filenameSlugOverrides[baseName] ??
        baseName
          .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
          .replace(/\s+/g, '-')
          .toLowerCase()
      if (slug) {
        navigate(`/components/${slug}`)
      }
    }
  }

  return (
    <Modal
      isOpen={show}
      onClose={onClose}
      title="Import"
      layer="layer-1"
      primaryActionLabel="Import"
      onPrimaryAction={handleImport}
      primaryActionDisabled={selectedFileNames.length === 0 || loading}
      onSecondaryAction={onClose}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--recursica_brand_dimensions_general_md)',
        }}
      >
        <SegmentedControl
          items={[
            {
              value: 'local',
              label: 'Local',
            },
            {
              value: 'github',
              label: 'GitHub',
            },
            ...(import.meta.env.DEV
              ? [
                  {
                    value: 'test-files',
                    label: 'Test',
                  },
                ]
              : []),
          ]}
          value={mode}
          onChange={handleModeChange}
          fullWidth
          layer="layer-1"
        />

        {mode === 'local' && (
          <div style={{ marginTop: '8px' }}>
            <FileUpload
              label="JSON File(s)"
              helpText="Drop recursica-export.zip, or individual .json files (tokens, brand, ui-kit)"
              accept="application/json,.json,application/zip,.zip"
              multiple
              layer="layer-1"
              layout="stacked"
              disableTopBottomMargin
              files={uploadedFiles}
              onUpload={(files: File[]) => {
                const dt = new DataTransfer()
                files.forEach((f) => dt.items.add(f))
                onFileSelect(dt.files)
                setUploadedFiles(
                  files.map((f, i) => ({
                    id: `file-${i}`,
                    name: f.name,
                    size: f.size,
                    type: f.type,
                    status: 'success' as const,
                  })),
                )
              }}
              onRemove={(fileId: string) => {
                const updated = uploadedFiles.filter((f) => f.id !== fileId)
                setUploadedFiles(updated)

                // If we removed a file, we need to pass the remaining files back to onFileSelect
                // But FileUpload doesn't easily let us get the actual File objects back
                // For simplicity, we just clear everything and rely on the parent state
                onClearFiles()
              }}
            />
          </div>
        )}

        {mode === 'test-files' && import.meta.env.DEV && (
          <div style={{ marginTop: '8px' }}>
            <Dropdown
              label="Component"
              layer="layer-1"
              value={selectedTestFile}
              items={Object.keys(devTestFilesMap)
                .sort()
                .map((path) => {
                  const name = path.split('/').pop() || ''
                  return { value: path, label: toSentenceCase(name) }
                })}
              onChange={handleTestFileSelect}
              maxHeight={200}
            />
            {error && (
              <div
                style={{
                  marginTop: '16px',
                  padding: '12px',
                  backgroundColor: '#fee',
                  color: '#c00',
                  borderRadius: '4px',
                  fontSize: '14px',
                }}
              >
                {error}
              </div>
            )}
          </div>
        )}

        {mode === 'github' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: '150px',
              marginTop: '8px',
            }}
          >
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                overflowX: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              {githubStep === 'auth' && (
                <>
                  <p style={{ margin: 0, opacity: 0.8, fontSize: '14px' }}>
                    Authenticate with GitHub to import design tokens directly from a repository.
                  </p>
                  {error && (
                    <div
                      style={{
                        padding: '12px',
                        backgroundColor:
                          'var(--recursica_brand_modes_light_palettes_palette_2_danger_color_tone, #fee)',
                        color: '#c00',
                        borderRadius: '4px',
                        fontSize: '14px',
                      }}
                    >
                      {error}
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      marginTop: '24px',
                    }}
                  >
                    <Button
                      variant="outline"
                      onClick={() => void handleAuthLogin()}
                      disabled={loading}
                    >
                      {loading ? 'Starting...' : 'Login to GitHub'}
                    </Button>
                  </div>
                </>
              )}

              {githubStep === 'repositories' && (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      marginBottom: '8px',
                    }}
                  >
                    {user && (
                      <Button variant="outline" size="small" onClick={handleLogout}>
                        Logout
                      </Button>
                    )}
                  </div>

                  {error && (
                    <div
                      style={{
                        padding: '12px',
                        backgroundColor: '#fee',
                        color: '#c00',
                        borderRadius: '4px',
                        fontSize: '14px',
                      }}
                    >
                      {error}
                    </div>
                  )}

                  {loading ? (
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0.7,
                      }}
                    >
                      Loading repositories...
                    </div>
                  ) : (
                    <>
                      {repositories.length === 0 ? (
                        <div
                          style={{
                            textAlign: 'center',
                            padding: '40px',
                            opacity: 0.5,
                            border: '1px solid var(--modal-border-color, rgba(0,0,0,0.1))',
                            borderRadius: 'var(--modal-border-radius)',
                          }}
                        >
                          No repositories available
                        </div>
                      ) : (
                        <Dropdown
                          label="Select Repository"
                          placeholder="Choose a repository..."
                          layer="layer-1"
                          items={repositories.map((repo): DropdownItem => {
                            const StarIcon = iconNameToReactComponent('star')
                            const isSandbox = isSandboxRepo(repo)
                            const label = isSandbox
                              ? 'Recursica Sandbox (come play around)'
                              : `${repo.owner.login} / ${repo.name}`
                            return {
                              value: repo.id.toString(),
                              label: label,
                              leadingIcon:
                                isSandbox && StarIcon ? (
                                  <StarIcon style={{ width: 16, height: 16 }} />
                                ) : undefined,
                              leadingIconType: isSandbox ? 'icon' : 'none',
                            }
                          })}
                          onChange={(val) => {
                            const repo = repositories.find((r) => r.id.toString() === val)
                            if (repo) void handleRepoSelect(repo)
                          }}
                          maxHeight={200}
                        />
                      )}
                    </>
                  )}
                </>
              )}

              {githubStep === 'fetch-files' && selectedRepo && (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ fontSize: '14px', fontWeight: 500 }}>
                      {selectedRepo.owner.login}/{selectedRepo.name}
                    </div>
                    <Button
                      variant="text"
                      size="small"
                      onClick={() => {
                        setGithubStep('repositories')
                        setError(null)
                      }}
                      disabled={loading}
                    >
                      Change Repo
                    </Button>
                  </div>

                  {loading ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '40px',
                      }}
                    >
                      <div style={{ marginBottom: '16px', fontSize: '14px' }}>
                        Scanning repository for recursively exported design tokens...
                      </div>
                    </div>
                  ) : error ? (
                    <div
                      style={{
                        padding: '12px',
                        backgroundColor: '#fee',
                        color: '#c00',
                        borderRadius: '4px',
                        fontSize: '14px',
                      }}
                    >
                      {error}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '16px',
                        backgroundColor:
                          'var(--recursica_brand_modes_light_layers_layer-2_surface, rgba(0,0,0,0.02))',
                        borderRadius: '8px',
                      }}
                    >
                      <div style={{ fontSize: '14px', marginBottom: '12px' }}>
                        Found {selectedFileNames.length} file(s) to import:
                      </div>
                      <ul
                        style={{
                          margin: 0,
                          paddingLeft: '20px',
                          fontSize: '14px',
                        }}
                      >
                        {selectedFileNames.map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                      <div
                        style={{
                          marginTop: '16px',
                          fontSize: '14px',
                          opacity: 0.8,
                        }}
                      >
                        Click <strong>Import</strong> to continue.
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
