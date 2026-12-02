import { initAnalytics } from './analytics'
import { initSentry } from './sentry'

export { track } from './analytics'

/** Starts error reporting and analytics. Call once, before the first render. */
export function initObservability(): void {
  initSentry()
  initAnalytics()
}
