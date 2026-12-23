const BASE_URL = import.meta.env.VITE_RECURSICA_API_URL

// Validate BASE_URL at runtime
const getBaseUrl = (): string => {
  if (!BASE_URL) {
    const errorMessage =
      'VITE_RECURSICA_API_URL environment variable is not set. Please configure this in your environment or .env file.'
    throw new Error(errorMessage)
  }
  return BASE_URL
}

// API endpoints configuration - validate BASE_URL when accessed
export const API_ENDPOINTS = {
  get sandboxCreatePr() {
    return `${getBaseUrl()}/api/sandbox/create-pr`
  },
} as const
