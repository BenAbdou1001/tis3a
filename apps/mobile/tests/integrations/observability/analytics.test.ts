import type * as Analytics from '@/integrations/observability/analytics'

const capture = jest.fn()
const mockPostHog = jest.fn(() => ({ capture }))
jest.mock('posthog-react-native', () => ({
  __esModule: true,
  default: mockPostHog,
}))

function load(key: string | undefined) {
  jest.resetModules()
  jest.doMock('@/shared/lib/env', () => ({
    env: { EXPO_PUBLIC_POSTHOG_KEY: key },
  }))
  return require('@/integrations/observability/analytics') as typeof Analytics
}

describe('analytics', () => {
  afterEach(() => jest.clearAllMocks())

  it('sends nothing without a key', () => {
    const { initAnalytics, track } = load(undefined)

    initAnalytics()
    track('plan_saved')

    expect(mockPostHog).not.toHaveBeenCalled()
    expect(capture).not.toHaveBeenCalled()
  })

  it('sends approved events once started', () => {
    const { initAnalytics, track } = load('phc_test')

    initAnalytics()
    track('session_saved', { minutes: 30 })

    expect(mockPostHog).toHaveBeenCalledWith(
      'phc_test',
      expect.objectContaining({ host: 'https://eu.i.posthog.com' }),
    )
    expect(capture).toHaveBeenCalledWith('session_saved', { minutes: 30 })
  })

  it('rejects an event outside the approved list at compile time', () => {
    const { track } = load(undefined)

    // @ts-expect-error 'unknown_event' is not an AnalyticsEvent
    track('unknown_event')
  })
})
