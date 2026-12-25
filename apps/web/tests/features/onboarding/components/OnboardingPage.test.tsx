import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OnboardingPage } from '@/features/onboarding'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { placeFixture, previewFixture } from '../../../mocks/fixtures/locations'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const YES = 'نعم، هذه مدينتي'

const constantine = placeFixture({
  displayName: 'قسنطينة',
  city: 'قسنطينة',
  lat: 36.365,
  lng: 6.6147,
})

/** The API of a new user; every search answers with `places`. */
function mockApi(places = [placeFixture()]) {
  const saves: unknown[] = []
  const searches: string[] = []
  const completed = { count: 0 }
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/locations/search'), ({ request }) => {
      searches.push(new URL(request.url).searchParams.get('q') ?? '')
      return HttpResponse.json({ data: places })
    }),
    http.get(url('/locations/preview'), () =>
      HttpResponse.json({ data: previewFixture() }),
    ),
    http.put(url('/me/settings'), async ({ request }) => {
      saves.push(await request.json())
      return HttpResponse.json({ data: { ...meFixture(), refetch: [] } })
    }),
    http.post(url('/me/onboarding/complete'), () => {
      completed.count += 1
      return HttpResponse.json({ data: meFixture() })
    }),
  )
  return { saves, searches, completed }
}

const inTimezone = (timeZone: string) =>
  vi
    .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
    .mockReturnValue({ timeZone } as Intl.ResolvedDateTimeFormatOptions)

/** Algiers is one hour ahead of UTC. */
const at = (time: string) =>
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${time}:00+01:00`) })

/** Confirms the city and skips the film of the day. */
async function arrive() {
  const user = userEvent.setup()
  const { router } = await renderWithRouter(<OnboardingPage />)
  await waitFor(() =>
    expect(screen.getByRole('button', { name: YES })).toBeEnabled(),
  )
  await user.click(screen.getByRole('button', { name: YES }))
  expect(
    await screen.findByRole('heading', { name: 'هذا يومك' }),
  ).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'تخطّي' }))
  await screen.findByRole('button', { name: 'لنبدأ' })
  return { user, router }
}

describe('OnboardingPage', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    inTimezone('Africa/Algiers')
  })
  afterEach(() => {
    // First: a page still on screen would read the machine's own time zone.
    cleanup()
    restoreBrowserGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
    useFirstWeekStore.getState().reset()
  })

  it('finds the city from the time zone, and saves it with the first settings', async () => {
    at('2026-12-23T15:30')
    const { saves, searches } = mockApi()
    await arrive()
    expect(searches).toEqual(['Algiers'])
    expect(saves).toEqual([
      expect.objectContaining({
        location: expect.objectContaining({ city: 'الجزائر' }),
        calcMethod: 'algeria',
        weekStartDow: 6,
      }),
    ])
  })

  it('says when it is and what is left of the week, then goes to the plan', async () => {
    at('2026-12-23T15:30')
    const { completed } = mockApi()
    const { user, router } = await arrive()
    expect(
      screen.getByRole('heading', { name: 'نحن الآن في عصر الأربعاء' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/بقي من أسبوعك 4 أيام/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'لنبدأ' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/plan'))
    expect(completed.count).toBe(1)
    expect(useFirstWeekStore.getState()).toMatchObject({
      owner: meFixture().id,
      week: { step: 1, from: null, today: null },
    })
  })

  it('plans from tomorrow after Isha on the last day of the week', async () => {
    at('2026-12-26T21:00')
    mockApi()
    const { user } = await arrive()
    expect(
      screen.getByRole('heading', {
        name: 'انتهى أسبوع، ويبدأ غدًا أسبوع جديد',
      }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'لنبدأ' }))
    await waitFor(() =>
      expect(useFirstWeekStore.getState().week.from).toBe('2026-12-27'),
    )
  })

  it('lets the user do it later: Today, with the first step kept', async () => {
    at('2026-12-23T15:30')
    mockApi()
    const { user, router } = await arrive()
    await user.click(screen.getByRole('button', { name: 'أكمل لاحقًا' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(useFirstWeekStore.getState().week).toMatchObject({
      step: 1,
      today: 'home',
    })
  })

  it('searches for another city', async () => {
    const { saves } = mockApi([placeFixture(), constantine])
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage />)
    await user.click(await screen.findByRole('button', { name: 'مدينة أخرى' }))
    await user.type(screen.getByRole('searchbox'), 'قسنطينة')
    await user.click(
      await screen.findByRole('button', { name: /قسنطينة/ }, { timeout: 3000 }),
    )
    expect(
      await screen.findByRole('heading', { name: 'هذا يومك' }),
    ).toBeInTheDocument()
    expect(saves).toEqual([
      expect.objectContaining({
        location: expect.objectContaining({ city: 'قسنطينة' }),
      }),
    ])
  })

  it('asks at once when no city keeps the time of the device', async () => {
    inTimezone('Europe/Paris')
    mockApi()
    await renderWithRouter(<OnboardingPage />)
    expect(
      await screen.findByRole('heading', { name: 'في أي مدينة أنت؟' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('asks at once when the time zone names no city', async () => {
    inTimezone('UTC')
    const { searches } = mockApi()
    await renderWithRouter(<OnboardingPage />)
    expect(await screen.findByRole('searchbox')).toBeInTheDocument()
    expect(searches).toEqual([])
  })

  it('keeps the question and says why when the city is not saved', async () => {
    const user = userEvent.setup()
    mockApi()
    server.use(
      http.put(url('/me/settings'), () =>
        HttpResponse.json(errorFixture('app', 'internal'), { status: 500 }),
      ),
    )
    await renderWithRouter(<OnboardingPage />)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: YES })).toBeEnabled(),
    )
    await user.click(screen.getByRole('button', { name: YES }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: YES })).toBeEnabled()
  })
})
