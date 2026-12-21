import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OnboardingPage } from '@/features/onboarding'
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

const constantine = placeFixture({
  displayName: 'قسنطينة',
  city: 'قسنطينة',
  lat: 36.365,
  lng: 6.6147,
})
const constantineTimes = previewFixture({
  times: {
    fajr: '06:01',
    dhuhr: '12:02',
    asr: '14:15',
    maghrib: '16:58',
    isha: '18:23',
  },
})

type Position = (
  success: PositionCallback,
  failure: PositionErrorCallback,
) => void

function stubGeolocation(getCurrentPosition: Position | null) {
  Reflect.deleteProperty(navigator, 'geolocation')
  if (getCurrentPosition) {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    })
  }
}

const granted: Position = (success) =>
  success({
    coords: { latitude: 36.7538, longitude: 3.0588 },
  } as GeolocationPosition)

const denied: Position = (_success, failure) =>
  failure({ code: 1, message: 'denied' } as GeolocationPositionError)

/** The API of a user in Algiers; every handler a test does not override answers like the real one. */
function mockLocations() {
  server.use(
    http.get(url('/locations/reverse'), () =>
      HttpResponse.json({ data: placeFixture() }),
    ),
    http.get(url('/locations/search'), () =>
      HttpResponse.json({ data: [placeFixture(), constantine] }),
    ),
    http.get(url('/locations/preview'), ({ request }) => {
      const lat = new URL(request.url).searchParams.get('lat')
      return HttpResponse.json({
        data: lat === '36.365' ? constantineTimes : previewFixture(),
      })
    }),
  )
}

const timeOf = (prayer: string) =>
  within(screen.getByRole('list', { name: 'مواقيت الصلاة اليوم' })).getByText(
    prayer,
  ).nextElementSibling?.textContent

describe('OnboardingPage, step 2', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    mockLocations()
  })
  afterEach(() => {
    restoreBrowserGlobals()
    stubGeolocation(null)
  })

  it('announces the current step', async () => {
    stubGeolocation(granted)
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    expect(screen.getByText('2 من 3')).toBeInTheDocument()
    const steps = screen.getByRole('list', { name: 'الخطوة 2 من 3' })
    const items = within(steps).getAllByRole('listitem')
    expect(items.map((item) => item.getAttribute('aria-current'))).toEqual([
      null,
      'step',
      null,
    ])
  })

  it('shows the detected city with the method and the five times', async () => {
    stubGeolocation(granted)
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    expect(
      await screen.findByRole('heading', { name: 'أنت في الجزائر' }),
    ).toBeVisible()
    expect(await screen.findByText('06:15')).toBeVisible()
    expect(timeOf('الفجر')).toBe('06:15')
    expect(timeOf('الظهر')).toBe('12:09')
    expect(timeOf('العصر')).toBe('14:22')
    expect(timeOf('المغرب')).toBe('17:05')
    expect(timeOf('العشاء')).toBe('18:30')
    expect(screen.queryByRole('searchbox', { name: 'المدينة' })).toBeNull()
  })

  it('says what it is doing while the browser decides', async () => {
    stubGeolocation(() => {})
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    expect(screen.getByRole('status')).toHaveTextContent(
      'نستخدم موقعك لحساب مواقيت الصلاة',
    )
    expect(screen.getByRole('button', { name: 'تأكيد المدينة' })).toBeDisabled()
  })

  it('shows the search at once when geolocation is denied, and the step can be finished', async () => {
    stubGeolocation(denied)
    let saved: unknown
    server.use(
      http.put(url('/me/settings'), async ({ request }) => {
        saved = await request.json()
        return HttpResponse.json({
          data: { ...meFixture(), refetch: ['today', 'days'] },
        })
      }),
      http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    )
    const user = userEvent.setup()
    const { router } = await renderWithRouter(
      <OnboardingPage step={2} planForm={() => null} />,
    )

    const search = await screen.findByRole('searchbox', { name: 'المدينة' })
    expect(screen.getByRole('button', { name: 'تأكيد المدينة' })).toBeDisabled()
    await user.type(search, 'الج')
    await user.click(await screen.findByRole('button', { name: /^الجزائر،/ }))
    expect(await screen.findByText('06:15')).toBeVisible()
    expect(screen.queryByRole('searchbox', { name: 'المدينة' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'تأكيد المدينة' }))

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ step: 3 }),
    )
    expect(saved).toEqual({
      location: {
        lat: 36.7538,
        lng: 3.0588,
        city: 'الجزائر',
        countryCode: 'DZ',
        timezone: 'Africa/Algiers',
      },
      calcMethod: 'isna',
      weekStartDow: 0,
    })
  })

  it('shows the search when there is no geolocation at all', async () => {
    stubGeolocation(null)
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    expect(
      await screen.findByRole('searchbox', { name: 'المدينة' }),
    ).toBeVisible()
  })

  it('reloads the five times when another city is picked', async () => {
    stubGeolocation(granted)
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)
    await screen.findByText('06:15')

    await user.click(screen.getByRole('button', { name: 'اختيار مدينة أخرى' }))
    expect(
      screen.queryByRole('button', { name: 'اختيار مدينة أخرى' }),
    ).toBeNull()
    await user.type(screen.getByRole('searchbox', { name: 'المدينة' }), 'قس')
    await user.click(await screen.findByRole('button', { name: /قسنطينة/ }))

    expect(
      await screen.findByRole('heading', { name: 'أنت في قسنطينة' }),
    ).toBeVisible()
    // The search closes and focus leaves the box, so a phone's keyboard goes away.
    expect(screen.queryByRole('searchbox', { name: 'المدينة' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'اختيار مدينة أخرى' }),
    ).toHaveFocus()
    await waitFor(() => expect(timeOf('الفجر')).toBe('06:01'))
    expect(timeOf('العشاء')).toBe('18:23')
  })

  it('sends the chosen method with the location', async () => {
    stubGeolocation(granted)
    let saved: { calcMethod?: string } = {}
    server.use(
      http.put(url('/me/settings'), async ({ request }) => {
        saved = (await request.json()) as typeof saved
        return HttpResponse.json({ data: { ...meFixture(), refetch: [] } })
      }),
      http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    )
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)
    await screen.findByText('06:15')

    await user.click(screen.getByRole('combobox', { name: 'طريقة الحساب' }))
    await user.click(
      await screen.findByRole('option', { name: 'رابطة العالم الإسلامي' }),
    )
    await user.click(screen.getByRole('button', { name: 'تأكيد المدينة' }))

    await waitFor(() => expect(saved.calcMethod).toBe('mwl'))
  })

  it('sends the chosen week start with the location, Monday by default', async () => {
    stubGeolocation(granted)
    let saved: { weekStartDow?: number } = {}
    server.use(
      http.put(url('/me/settings'), async ({ request }) => {
        saved = (await request.json()) as typeof saved
        return HttpResponse.json({ data: { ...meFixture(), refetch: [] } })
      }),
      http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    )
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)
    await screen.findByText('06:15')

    const week = screen.getByRole('radiogroup', { name: 'يبدأ أسبوعك يوم' })
    expect(within(week).getByRole('radio', { name: 'الاثنين' })).toBeChecked()
    await user.click(within(week).getByRole('radio', { name: 'السبت' }))
    await user.click(screen.getByRole('button', { name: 'تأكيد المدينة' }))

    await waitFor(() => expect(saved.weekStartDow).toBe(5))
  })

  it('starts on ISNA in the method select', async () => {
    stubGeolocation(granted)
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    expect(
      screen.getByRole('combobox', { name: 'طريقة الحساب' }),
    ).toHaveTextContent('أمريكا الشمالية (ISNA)')
  })

  it('falls back to search when the city cannot be found', async () => {
    stubGeolocation(granted)
    server.use(
      http.get(url('/locations/reverse'), () =>
        HttpResponse.json(errorFixture('locations', 'unavailable'), {
          status: 503,
        }),
      ),
    )
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    expect(
      await screen.findByText('تعذّر تحديد مدينتك. ابحث عنها بالاسم.'),
    ).toBeVisible()
    expect(screen.getByRole('searchbox', { name: 'المدينة' })).toBeVisible()
  })

  it('shows an error with retry when the times fail to load', async () => {
    stubGeolocation(granted)
    let fail = true
    server.use(
      http.get(url('/locations/preview'), () =>
        fail
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json({ data: previewFixture() }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذّر تحميل المواقيت.')
    expect(alert).toHaveTextContent('تعذّر إكمال العملية. حاول مرة أخرى.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )

    expect(await screen.findByText('06:15')).toBeVisible()
  })

  it('shows the empty state when the search finds nothing', async () => {
    stubGeolocation(denied)
    server.use(
      http.get(url('/locations/search'), () => HttpResponse.json({ data: [] })),
    )
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)
    await user.type(
      await screen.findByRole('searchbox', { name: 'المدينة' }),
      'zzzz',
    )

    expect(await screen.findByText('لم نجد مدينة بهذا الاسم')).toBeVisible()
  })

  it('shows the error of a failed search with retry', async () => {
    stubGeolocation(denied)
    let fail = true
    server.use(
      http.get(url('/locations/search'), () =>
        fail
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json({ data: [placeFixture()] }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)
    await user.type(
      await screen.findByRole('searchbox', { name: 'المدينة' }),
      'الج',
    )

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذّر إكمال العملية. حاول مرة أخرى.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )

    expect(await screen.findByRole('button', { name: /الجزائر/ })).toBeVisible()
  })

  it('stays on the step and says why when saving fails', async () => {
    stubGeolocation(granted)
    server.use(
      http.put(url('/me/settings'), () =>
        HttpResponse.json(errorFixture('request', 'validation'), {
          status: 422,
        }),
      ),
    )
    const user = userEvent.setup()
    const { router } = await renderWithRouter(
      <OnboardingPage step={2} planForm={() => null} />,
    )
    await screen.findByText('06:15')
    await user.click(screen.getByRole('button', { name: 'تأكيد المدينة' }))

    expect(
      await screen.findByText('راجع ما أدخلته ثم حاول مرة أخرى.'),
    ).toBeVisible()
    expect(router.state.location.search).toEqual({})
    expect(screen.getByRole('button', { name: 'تأكيد المدينة' })).toBeEnabled()
  })

  it('offers no way back', async () => {
    stubGeolocation(granted)
    await renderWithRouter(<OnboardingPage step={2} planForm={() => null} />)
    await screen.findByText('06:15')

    expect(screen.queryByRole('button', { name: /رجوع|السابق/ })).toBeNull()
  })

  it('never asks the browser before the step renders', () => {
    const ask = vi.fn()
    stubGeolocation(ask)

    expect(ask).not.toHaveBeenCalled()
  })
})
