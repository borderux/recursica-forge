/**
 * Error reporter
 *
 * The one place a failure the app cannot recover from by itself is reported. Each report is
 * written to the console (so the bug-report capture carries its stack) and kept in a list the
 * shell shows as error toasts, each with a button that files a GitHub issue for it.
 *
 * Call `reportError` only where a failure is expected and the code can carry on without the
 * result: a font that will not download, one file in a batch that will not fetch. Anything else
 * should throw; the global `error` and `unhandledrejection` listeners in main.tsx report those.
 *
 * A failure whose message is already on screen is not reported again, so an error raised on
 * every render, or seen by both an error boundary and the global listener, shows one toast.
 */

export interface ReportedError {
  id: number
  /** What the app was doing, in words a user understands: "Loading font Inter". */
  context: string
  error: Error
}

type Listener = () => void

let reports: readonly ReportedError[] = []
let nextId = 1
const listeners = new Set<Listener>()

function emit() {
  listeners.forEach((listener) => listener())
}

function toError(value: unknown): Error {
  if (value instanceof Error) return value
  return new Error(typeof value === 'string' ? value : JSON.stringify(value))
}

export function reportError(context: string, error: unknown): void {
  const reported = toError(error)
  if (reports.some((report) => report.error.message === reported.message)) return
  const report: ReportedError = { id: nextId++, context, error: reported }
  console.error(`[${context}]`, report.error)
  reports = [...reports, report]
  emit()
}

export function dismissReportedError(id: number): void {
  reports = reports.filter((report) => report.id !== id)
  emit()
}

export function getReportedErrors(): readonly ReportedError[] {
  return reports
}

export function subscribeToReportedErrors(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Markdown describing one report, for the body of a GitHub issue. */
export function describeReportedError(report: ReportedError): string {
  return [
    `**${report.context}**`,
    '',
    '```',
    report.error.stack ?? report.error.message,
    '```',
  ].join('\n')
}
