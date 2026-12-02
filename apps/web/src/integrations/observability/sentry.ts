import * as Sentry from '@sentry/react'
import { env } from '@/shared/lib/env'
import { scrubBreadcrumb, scrubSentryEvent } from './scrub'

let started = false

/** Starts Sentry in the browser. Without `VITE_SENTRY_DSN` nothing starts and nothing is sent. */
export function initSentry(): void {
  if (started || !env.VITE_SENTRY_DSN) {
    return
  }
  started = true
  Sentry.init({
    dsn: env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    tracesSampleRate: 0,
    beforeSend: scrubSentryEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  })
}

/** Reports an error. A no-op while Sentry is off. */
export function captureError(error: unknown): void {
  Sentry.captureException(error)
}
