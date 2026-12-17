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

export const ComplianceContext = createContext<ComplianceContextValue>({
  issues: [],
  componentIssues: [],
  issueCount: 0,
  lightIssueCount: 0,
  darkIssueCount: 0,
  runScan: () => {},
  applySuggestion: () => false,
  applyAllSuggestions: () => 0,
})

export function useCompliance() {
  return useContext(ComplianceContext)
}
