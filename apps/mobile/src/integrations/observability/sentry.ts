import * as Sentry from '@sentry/react-native'
import { env } from '@/shared/lib/env'
import { scrubBreadcrumb, scrubSentryEvent } from './scrub'

let started = false

/** Starts Sentry. Without `EXPO_PUBLIC_SENTRY_DSN` nothing starts and nothing is sent. */
export function initSentry(): void {
  if (started || !env.EXPO_PUBLIC_SENTRY_DSN) {
    return
  }
  started = true
  Sentry.init({
    dsn: env.EXPO_PUBLIC_SENTRY_DSN,
    environment: __DEV__ ? 'development' : 'production',
    tracesSampleRate: 0,
    beforeSend: scrubSentryEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  })
}
