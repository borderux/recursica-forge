/**
 * ComplianceProvider
 *
 * Wraps the ComplianceService singleton and provides reactive state
 * to React components (nav badges, compliance page, export modal).
 */

import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  getComplianceService,
  type ComplianceIssue,
  type ComponentComplianceIssue,
} from './ComplianceService'
import { ComplianceContext } from './ComplianceContext'

export function ComplianceProvider({ children }: { children: React.ReactNode }) {
  const [issues, setIssues] = useState<ComplianceIssue[]>(() =>
    getComplianceService().getThemeIssues(),
  )
  const [componentIssues, setComponentIssues] = useState<ComponentComplianceIssue[]>(() =>
    getComplianceService().getComponentIssues(),
  )
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    const handleIssuesChanged = () => {
      if (!mountedRef.current) return
      const service = getComplianceService()
      setIssues(service.getThemeIssues())
      setComponentIssues(service.getComponentIssues())
    }

    // Listen for compliance events
    window.addEventListener('complianceIssuesChanged', handleIssuesChanged)

    return () => {
      mountedRef.current = false
      window.removeEventListener('complianceIssuesChanged', handleIssuesChanged)
    }
  }, [])

  const runScan = useCallback(() => {
    getComplianceService().runFullScan()
  }, [])

  const applySuggestion = useCallback((id: string) => {
    return getComplianceService().applySuggestion(id)
  }, [])

  const applyAllSuggestions = useCallback(() => {
    return getComplianceService().applyAllSuggestions()
  }, [])

  const issueCount = issues.length + componentIssues.length
  const lightIssueCount = issues.filter((i) => i.mode === 'light').length
  const darkIssueCount = issues.filter((i) => i.mode === 'dark').length

  return (
    <ComplianceContext.Provider
      value={{
        issues,
        componentIssues,
        issueCount,
        lightIssueCount,
        darkIssueCount,
        runScan,
        applySuggestion,
        applyAllSuggestions,
      }}
    >
      {children}
    </ComplianceContext.Provider>
  )
}
