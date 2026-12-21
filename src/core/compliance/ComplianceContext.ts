/**
 * ComplianceContext — React context for AA compliance state, and its hook.
 * The provider is in ComplianceProvider.tsx.
 */

import { createContext, useContext } from 'react'
import { type ComplianceIssue, type ComponentComplianceIssue } from './ComplianceService'

export interface ComplianceContextValue {
  /** Theme issues only (palette, core, layer) */
  issues: ComplianceIssue[]
  /** Deduplicated dual-mode component issues */
  componentIssues: ComponentComplianceIssue[]
  /** Total count of all issues (theme + component) */
  issueCount: number
  lightIssueCount: number
  darkIssueCount: number
  runScan: () => void
  applySuggestion: (id: string) => boolean
  applyAllSuggestions: () => number
}

export const ComplianceContext = createContext<ComplianceContextValue | null>(null)

export function useCompliance(): ComplianceContextValue {
  const ctx = useContext(ComplianceContext)
  if (!ctx) throw new Error('useCompliance must be used within ComplianceProvider')
  return ctx
}
