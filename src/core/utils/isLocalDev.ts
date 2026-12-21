/**
 * Local development check
 *
 * True only when the app runs from the Vite dev server (`import.meta.env.DEV`) and is opened on
 * this machine. Gates developer controls (CSS audit auto-run, simulated version update) so they
 * never appear in production builds or on hosted previews.
 */

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])

export const isLocalDev: boolean =
  import.meta.env.DEV && LOCAL_HOSTNAMES.has(window.location.hostname)
