/**
 * Shows each error sent to the error reporter as a toast, with a button that files a GitHub
 * issue carrying the error's context and stack.
 */

import { useSyncExternalStore } from 'react'
import { Toast } from '../../components/adapters/Toast'
import { Button } from '../../components/adapters/Button'
import {
  describeReportedError,
  dismissReportedError,
  getReportedErrors,
  subscribeToReportedErrors,
} from '../../core/errors/errorReporter'
import { createBugReport } from './utils/bugReport'

export function ErrorToasts() {
  const reports = useSyncExternalStore(subscribeToReportedErrors, getReportedErrors)

  return reports.map((report) => (
    <Toast
      key={report.id}
      variant="error"
      layer="layer-0"
      onClose={() => dismissReportedError(report.id)}
      action={
        <Button
          variant="solid"
          size="small"
          layer="layer-0"
          onClick={() => {
            createBugReport({ heading: 'Error', body: describeReportedError(report) })
            dismissReportedError(report.id)
          }}
          style={{ minWidth: 'auto' }}
        >
          Report bug
        </Button>
      }
    >
      {report.context} failed: {report.error.message}
    </Toast>
  ))
}
