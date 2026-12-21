import { afterEach, describe, expect, it, vi } from 'vitest'

const posthog = vi.hoisted(() => ({ init: vi.fn(), capture: vi.fn() }))
vi.mock('posthog-js', () => ({ default: posthog }))

async function load(key: string | undefined) {
  vi.resetModules()
  vi.doMock('@/shared/lib/env', () => ({
    env: {
      VITE_POSTHOG_KEY: key,
      VITE_POSTHOG_HOST: 'https://eu.i.posthog.com',
    },
  }))
  return import('@/integrations/observability/analytics')
}

describe('analytics', () => {
  afterEach(() => vi.clearAllMocks())

  it('sends nothing without a key', async () => {
    const { initAnalytics, track } = await load(undefined)

    initAnalytics()
    track('plan_saved')

    expect(posthog.init).not.toHaveBeenCalled()
    expect(posthog.capture).not.toHaveBeenCalled()
  })

  it('starts with autocapture off and sends approved events', async () => {
    const { initAnalytics, track } = await load('phc_test')

    initAnalytics()
    track('session_saved', { minutes: 30 })

    expect(posthog.init).toHaveBeenCalledWith(
      'phc_test',
      expect.objectContaining({
        api_host: 'https://eu.i.posthog.com',
        autocapture: false,
      }),
    )
    expect(posthog.capture).toHaveBeenCalledWith('session_saved', {
      minutes: 30,
    })
  })

  it('rejects an event outside the approved list at compile time', async () => {
    const { track } = await load(undefined)

    // @ts-expect-error 'unknown_event' is not an AnalyticsEvent
    track('unknown_event')
  })
})
