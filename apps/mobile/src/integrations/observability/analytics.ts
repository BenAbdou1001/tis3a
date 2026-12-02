import PostHog from 'posthog-react-native'
import type { AnalyticsEvent } from '@tis3a/contracts'
import { env } from '@/shared/lib/env'

let client: PostHog | undefined

/** Starts PostHog with autocapture off. Without `EXPO_PUBLIC_POSTHOG_KEY` nothing is sent. */
export function initAnalytics(): void {
  if (client || !env.EXPO_PUBLIC_POSTHOG_KEY) {
    return
  }
  client = new PostHog(env.EXPO_PUBLIC_POSTHOG_KEY, {
    host: 'https://eu.i.posthog.com', // EU data region
    captureAppLifecycleEvents: false,
    personProfiles: 'never',
  })
}

/** Sends one of the approved product events (guides/general/quality-gates.md); any other name does not compile. */
export function track(
  event: AnalyticsEvent,
  props?: Record<string, string | number | boolean>,
): void {
  client?.capture(event, props)
}
