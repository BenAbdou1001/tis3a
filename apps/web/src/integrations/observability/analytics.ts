import posthog from 'posthog-js'
import type { AnalyticsEvent } from '@tis3a/contracts'
import { env } from '@/shared/lib/env'

let started = false

/** Starts PostHog in the browser with autocapture off. Without `VITE_POSTHOG_KEY` nothing is sent. */
export function initAnalytics(): void {
  if (started || !env.VITE_POSTHOG_KEY) {
    return
  }
  started = true
  posthog.init(env.VITE_POSTHOG_KEY, {
    api_host: 'https://eu.i.posthog.com', // EU data region
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    person_profiles: 'never',
  })
}

/** Sends one of the approved product events (guides/general/quality-gates.md); any other name does not compile. */
export function track(
  event: AnalyticsEvent,
  props?: Record<string, string | number | boolean>,
): void {
  if (!started) {
    return
  }
  posthog.capture(event, props)
}
