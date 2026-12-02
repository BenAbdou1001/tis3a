import { initAnalytics } from './analytics'
import { initSentry } from './sentry'

export { track } from './analytics'
export { captureError } from './sentry'

/** Starts error reporting and analytics, in the browser only. */
export function initObservability(): void {
  if (typeof window === 'undefined') {
    return
  }
  initSentry()
  initAnalytics()
}
