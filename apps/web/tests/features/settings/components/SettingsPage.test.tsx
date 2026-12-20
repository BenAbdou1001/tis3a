import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BlockSettingDto, DayDto, MeDto } from '@tis3a/contracts'
import { BLOCKS } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SettingsPage } from '@/features/settings'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

const algiers = (overrides: Partial<MeDto['settings']> = {}) =>
  meFixture({
    onboarded: true,
    emailVerified: true,
    hasGoogle: true,
    settings: {
      ...meFixture().settings,
      lat: 36.7538,
      lng: 3.0588,
      city: 'الجزائر',
      countryCode: 'DZ',
      timezone: 'Africa/Algiers',
      calcMethod: 'isna',
      ...overrides,
    },
  })

const oslo = () =>
  algiers({
    lat: 59.91387,
    lng: 10.75225,
    city: 'أوسلو',
    countryCode: 'NO',
    timezone: 'Europe/Oslo',
  })

const dayFor = (fajr: string): DayDto => ({
  date: '2026-12-15',
  timezone: 'Africa/Algiers',
  adjusted: false,
  prayers: [
    { name: 'fajr', time: fajr, at: '2026-12-15T05:00:00Z' },
    { name: 'dhuhr', time: '12:09', at: '2026-12-15T11:09:00Z' },
    { name: 'asr', time: '14:22', at: '2026-12-15T13:22:00Z' },
    { name: 'maghrib', time: '17:05', at: '2026-12-15T16:05:00Z' },
    { name: 'isha', time: '18:30', at: '2026-12-15T17:30:00Z' },
  ],
  // `before_dhuhr` does not exist today.
  blocks: BLOCKS.map((name, index) => ({
    name,
    start: name === 'before_dhuhr' ? '' : `0${index}:00`,
    end: name === 'before_dhuhr' ? '' : `0${index}:50`,
    durationMinutes: name === 'before_dhuhr' ? 0 : 50,
    type: 'focus' as const,
    exists: name !== 'before_dhuhr',
  })),
})

const defaultBlocks = (): BlockSettingDto[] =>
  BLOCKS.map((block) => ({
    block,
    type: block.startsWith('before_') ? 'rest' : 'focus',
  }))

function mockApi(me: MeDto = algiers()) {
  let current = me
  let blocks = defaultBlocks()
  const puts: unknown[] = []
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: current })),
    http.get(url('/days/get/:date'), () =>
      HttpResponse.json({
        data: dayFor(
          current.settings.calcMethod === 'isna' ? '06:15' : '06:40',
        ),
      }),
    ),
    http.get(url('/blocks/settings'), () =>
      HttpResponse.json({ data: blocks }),
    ),
    http.put(url('/blocks/settings'), async ({ request }) => {
      const body = (await request.json()) as { blocks: BlockSettingDto[] }
      puts.push(body)
      blocks = body.blocks
      return HttpResponse.json({ data: blocks })
    }),
    http.put(url('/me/settings'), async ({ request }) => {
      const body = (await request.json()) as Partial<MeDto['settings']>
      puts.push(body)
      current = { ...current, settings: { ...current.settings, ...body } }
      return HttpResponse.json({ data: { ...current, refetch: ['today'] } })
    }),
  )
  return puts
}

// The page plus the toaster the root layout mounts.
const renderPage = () =>
  renderWithRouter(
    <>
      <SettingsPage />
      <AppToaster />
    </>,
  )

describe('SettingsPage', () => {
  useFetchAdapter()
  beforeEach(() => stubBrowserGlobals())
  afterEach(() => restoreBrowserGlobals())

  it('shows the six rows in the prototype order under the header', async () => {
    mockApi()
    await renderPage()

    // The eyebrow comes first; the account row repeats the address.
    const [eyebrow] = await screen.findAllByText('salma@example.com')
    expect(eyebrow).toHaveClass('normal-case')
    expect(
      screen.getByRole('heading', { level: 1, name: 'الإعدادات' }),
    ).toBeVisible()
    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(titles).toEqual([
      'الحساب',
      'الموقع ومواقيت الصلاة',
      'يومك',
      'تذكير الصلاة',
      'الأسبوع',
      'بياناتك',
    ])
  })

  it('puts the habits sub-list inside Your day, above the blocks', async () => {
    mockApi()
    await renderWithRouter(<SettingsPage habits={<p>habits list</p>} />)
    const yourDay = (
      await screen.findByRole('heading', { level: 2, name: 'يومك' })
    ).closest('section')!
    expect(within(yourDay).getByText('habits list')).toBeVisible()
    const subtitles = within(yourDay)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(subtitles).toEqual(['العادات', 'الفترات'])
  })

  it('shows a pending state, then the page', async () => {
    mockApi()
    await renderPage()
    expect(screen.getByText('جارٍ التنفيذ…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'الحساب' })).toBeVisible()
  })

  it('shows the catalogue message with a retry when the settings fail to load', async () => {
    server.use(
      http.get(url('/me'), () =>
        HttpResponse.json(errorFixture('app', 'unauthorized'), {
          status: 500,
        }),
      ),
    )
    await renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر تحميل الإعدادات.',
    )
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeVisible()
  })

  it('lists the five times of today and the city with the method', async () => {
    mockApi()
    await renderPage()
    const times = await screen.findByRole('list', { name: 'مواقيت اليوم' })
    expect(within(times).getByText('06:15')).toBeVisible()
    expect(within(times).getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByText(/الجزائر/)).toBeVisible()
  })

  it('gives every block a labelled radio group and mutes the one that does not exist today', async () => {
    mockApi()
    await renderPage()
    const group = await screen.findByRole('radiogroup', {
      name: 'قبل الفجر: استخدم هذا الوقت لـ',
    })
    expect(within(group).getByRole('radio', { name: 'راحة' })).toBeChecked()
    expect(
      screen.getAllByRole('radiogroup', { name: /استخدم هذا الوقت لـ/ }),
    ).toHaveLength(10)
    expect(screen.getByText('لا يوجد اليوم')).toBeVisible()
  })

  it('saves a block change at once, all ten blocks, and says it applies from today', async () => {
    const puts = mockApi()
    await renderPage()
    const group = await screen.findByRole('radiogroup', {
      name: 'بعد الفجر: استخدم هذا الوقت لـ',
    })
    await userEvent.click(within(group).getByRole('radio', { name: 'راحة' }))

    expect(within(group).getByRole('radio', { name: 'راحة' })).toBeChecked()
    // The toaster also keeps an off-screen live copy for screen readers.
    expect(
      (await screen.findAllByText('يُطبَّق من اليوم')).length,
    ).toBeGreaterThan(0)
    const body = puts[0] as { blocks: BlockSettingDto[] }
    expect(body.blocks).toHaveLength(10)
    expect(
      body.blocks.find((entry) => entry.block === 'after_fajr')?.type,
    ).toBe('rest')
  })

  it('puts a block back when the save fails', async () => {
    mockApi()
    server.use(
      http.put(url('/blocks/settings'), () =>
        HttpResponse.json(errorFixture('app', 'forbidden'), { status: 500 }),
      ),
    )
    await renderPage()
    const group = await screen.findByRole('radiogroup', {
      name: 'بعد الفجر: استخدم هذا الوقت لـ',
    })
    await userEvent.click(within(group).getByRole('radio', { name: 'راحة' }))

    await waitFor(() =>
      expect(within(group).getByRole('radio', { name: 'تركيز' })).toBeChecked(),
    )
    expect(
      (await screen.findAllByText('لم تنجح العملية')).length,
    ).toBeGreaterThan(0)
  })

  it('reloads the times after a method change', async () => {
    const puts = mockApi()
    // Radix Select reads these from the DOM; jsdom has neither.
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    await renderPage()
    const times = await screen.findByRole('list', { name: 'مواقيت اليوم' })
    expect(within(times).getByText('06:15')).toBeVisible()

    await userEvent.click(
      screen.getByRole('combobox', { name: 'طريقة الحساب' }),
    )
    await userEvent.click(
      await screen.findByRole('option', { name: 'رابطة العالم الإسلامي' }),
    )

    expect(puts[0]).toEqual({ calcMethod: 'mwl' })
    expect(await screen.findByText('06:40')).toBeVisible()
  })

  it('shows the high-latitude rule for Oslo and hides it for Algiers', async () => {
    mockApi(oslo())
    const { unmount } = await renderPage()
    expect(
      await screen.findByRole('combobox', { name: 'قاعدة خطوط العرض العالية' }),
    ).toBeVisible()
    unmount()

    mockApi(algiers())
    await renderPage()
    await screen.findByRole('combobox', { name: 'طريقة الحساب' })
    expect(
      screen.queryByRole('combobox', { name: 'قاعدة خطوط العرض العالية' }),
    ).toBeNull()
  })

  it('saves the week start, and the weekly target in half-hour steps', async () => {
    const puts = mockApi()
    await renderPage()
    const week = await screen.findByRole('radiogroup', {
      name: 'يبدأ الأسبوع يوم',
    })
    const days = within(week)
      .getAllByRole('radio')
      .map((radio) => radio.textContent)
    expect(days[0]).toBe('السبت')
    expect(screen.getByText('يُطبَّق من الأسبوع القادم')).toBeVisible()
    await userEvent.click(within(week).getByRole('radio', { name: 'السبت' }))
    await waitFor(() => expect(puts).toContainEqual({ weekStartDow: 5 }))

    expect(screen.getByText('~2.1 س لكل نقطة')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'زيادة' }))
    await userEvent.click(screen.getByRole('button', { name: 'حفظ الهدف' }))
    await waitFor(() =>
      expect(puts).toContainEqual({ weeklyTargetMinutes: 1170 }),
    )
  })

  it('saves the theme and shows the sign-in methods', async () => {
    const puts = mockApi()
    await renderPage()
    expect(await screen.findByText(/طرق الدخول: Google/)).toBeVisible()
    const group = screen.getByRole('radiogroup', { name: 'المظهر' })
    await userEvent.click(within(group).getByRole('radio', { name: 'داكن' }))
    await waitFor(() => expect(puts).toContainEqual({ theme: 'dark' }))
  })
})
