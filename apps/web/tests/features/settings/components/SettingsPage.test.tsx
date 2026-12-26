import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import type { BlockSettingDto, DayDto, MeDto } from '@tis3a/contracts'
import { BLOCKS } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsPage } from '@/features/settings'
import * as avatarImage from '@/features/settings/lib/avatar-image'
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
const renderPage = (section?: ComponentProps<typeof SettingsPage>['section']) =>
  renderWithRouter(
    <>
      <SettingsPage section={section} />
      <AppToaster />
    </>,
  )

describe('SettingsPage', () => {
  useFetchAdapter()
  beforeEach(() => stubBrowserGlobals())
  afterEach(() => {
    vi.restoreAllMocks()
    restoreBrowserGlobals()
  })

  it('has three tabs with their addresses and opens the first', async () => {
    mockApi()
    await renderPage()
    const tabs = await screen.findByRole('navigation', {
      name: 'أقسام الإعدادات',
    })
    expect(
      within(tabs)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['يومك وصلاتك', '/settings?section=day'],
      ['مجالاتك وأسبوعك', '/settings?section=areas'],
      ['حسابك والتطبيق', '/settings?section=account'],
    ])
    expect(
      within(tabs).getByRole('link', { current: 'page' }),
    ).toHaveTextContent('يومك وصلاتك')
  })

  it.each([
    ['day', ['يومك', 'الموقع ومواقيت الصلاة', 'تذكير الصلاة']],
    ['areas', ['مجالاتك', 'الأسبوع', 'عاداتك']],
    ['account', ['الحساب', 'التطبيق', 'بياناتك']],
  ] as const)('shows the cards of the %s tab', async (section, titles) => {
    mockApi()
    await renderPage(section)
    await screen.findByRole('heading', { level: 2, name: titles[0] })
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent),
    ).toEqual(titles)
  })

  it('puts the areas and the habits in the tab of the week, and each reminder under its prayer', async () => {
    mockApi()
    const slots = {
      areas: <p>areas</p>,
      habits: <p>habits</p>,
      reminderOf: (prayer: string) => <p>{prayer}</p>,
    }
    const { unmount } = await renderWithRouter(
      <SettingsPage section="areas" {...slots} />,
    )
    expect(await screen.findByText('areas')).toBeVisible()
    expect(screen.getByText('habits')).toBeVisible()
    unmount()

    await renderWithRouter(<SettingsPage {...slots} />)
    const fajr = (
      await screen.findByRole('heading', { level: 3, name: /الفجر/ })
    ).closest('li')!
    expect(within(fajr).getByText('fajr')).toBeVisible()
    expect(within(fajr).getByText('06:15')).toBeVisible()
    expect(screen.queryByText('habits')).toBeNull()
  })

  it('shows a pending state, then the page', async () => {
    mockApi()
    await renderPage()
    expect(screen.getByLabelText('جارٍ التنفيذ…')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'يومك' }),
    ).toBeVisible()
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
    await renderPage('day')
    expect(await screen.findByText('06:15')).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5)
    await userEvent.click(
      screen.getByRole('button', { name: 'تغيير المدينة الجزائر' }),
    )
    expect(screen.getByRole('button', { name: 'إلغاء' })).toBeVisible()
  })

  it('shows every block with its type, the one that does not come today too', async () => {
    mockApi()
    await renderPage('day')
    expect(
      await screen.findByRole('button', { name: /^قبل الفجر: راحة/ }),
    ).toBeVisible()
    expect(
      screen.getAllByRole('button', { name: /^(قبل|بعد) .+: (تركيز|راحة)/ }),
    ).toHaveLength(10)
    expect(
      screen.getByRole('button', { name: 'قبل الظهر: راحة لا تأتي اليوم' }),
    ).toBeEnabled()
  })

  it('saves a block change at once, all ten blocks, and says it applies from today', async () => {
    const puts = mockApi()
    await renderPage('day')
    await userEvent.click(
      await screen.findByRole('button', { name: /^بعد الفجر: تركيز/ }),
    )

    expect(
      await screen.findByRole('button', { name: /^بعد الفجر: راحة/ }),
    ).toBeVisible()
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
    await renderPage('day')
    await userEvent.click(
      await screen.findByRole('button', { name: /^بعد الفجر: تركيز/ }),
    )

    expect(
      (await screen.findAllByText('تعذّر إكمال العملية. حاول مرة أخرى.')).length,
    ).toBeGreaterThan(0)
    expect(
      await screen.findByRole('button', { name: /^بعد الفجر: تركيز/ }),
    ).toBeVisible()
  })

  it('reloads the times after a method change', async () => {
    const puts = mockApi()
    // Radix Select reads these from the DOM; jsdom has neither.
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    await renderPage('day')
    expect(await screen.findByText('06:15')).toBeVisible()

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
    const { unmount } = await renderPage('day')
    expect(
      await screen.findByRole('combobox', { name: 'قاعدة خطوط العرض العالية' }),
    ).toBeVisible()
    unmount()

    mockApi(algiers())
    await renderPage('day')
    await screen.findByRole('combobox', { name: 'طريقة الحساب' })
    expect(
      screen.queryByRole('combobox', { name: 'قاعدة خطوط العرض العالية' }),
    ).toBeNull()
  })

  it('saves the week start, and the weekly target in half-hour steps', async () => {
    const puts = mockApi()
    await renderPage('areas')
    const week = await screen.findByRole('radiogroup', {
      name: 'يبدأ الأسبوع يوم',
    })
    const days = within(week)
      .getAllByRole('radio')
      .map((radio) => radio.textContent)
    expect(days[0]).toBe('السبت')
    expect(
      screen.getByText('إن كان أسبوعك مخطَّطًا، يُطبَّق بعد انتهائه'),
    ).toBeVisible()
    await userEvent.click(within(week).getByRole('radio', { name: 'السبت' }))
    await waitFor(() => expect(puts).toContainEqual({ weekStartDow: 5 }))

    expect(screen.getByText('~2.1 س لكل نقطة')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'زيادة' }))
    await userEvent.click(screen.getByRole('button', { name: 'حفظ الهدف' }))
    await waitFor(() =>
      expect(puts).toContainEqual({ weeklyTargetMinutes: 1170 }),
    )
  })

  it('moves a prayer to match the mosque, showing the time it gives', async () => {
    const user = userEvent.setup()
    const puts = mockApi(
      algiers({
        prayerOffsets: { fajr: 0, dhuhr: 2, asr: 0, maghrib: 0, isha: 0 },
      }),
    )
    await renderPage('day')
    await user.click(await screen.findByRole('button', { name: /الظهر \+2/ }))
    const dialog = await screen.findByRole('dialog', { name: 'مطابقة مسجدك' })
    const save = within(dialog).getByRole('button', { name: 'حفظ المواقيت' })
    expect(save).toBeDisabled()
    const fajr = within(dialog).getByRole('group', { name: 'دقائق الفجر' })
    await user.click(within(fajr).getByRole('button', { name: 'إنقاص' }))
    expect(await within(dialog).findByText('06:14')).toBeInTheDocument()
    // Today's answer already carries the saved minutes.
    expect(within(dialog).getByText('12:09')).toBeInTheDocument()
    await user.click(save)
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(puts).toEqual([
      { prayerOffsets: { fajr: -1, dhuhr: 2, asr: 0, maghrib: 0, isha: 0 } },
    ])
  })

  it('saves the days without focus at once and leaves one day to plan', async () => {
    const user = userEvent.setup()
    const puts = mockApi(algiers({ daysOff: [0, 1, 2, 3] }))
    await renderPage('areas')
    const days = await screen.findByRole('toolbar', {
      name: 'أيام بلا تركيز',
    })
    const day = (name: string) => within(days).getByRole('button', { name })
    expect(day('الاثنين')).toHaveAttribute('aria-pressed', 'true')
    await user.click(day('الجمعة'))
    await user.click(day('السبت'))
    await waitFor(() =>
      expect(puts).toEqual([
        { daysOff: [0, 1, 2, 3, 4] },
        { daysOff: [0, 1, 2, 3, 4, 5] },
      ]),
    )
    expect(day('الأحد')).toBeDisabled()
  })

  it('offers the password change only to an account with a password', async () => {
    mockApi({ ...algiers(), hasPassword: false })
    const { unmount } = await renderWithRouter(
      <SettingsPage section="account" password={<p>كلمة السر</p>} />,
    )
    await screen.findByText('salma@example.com')
    expect(screen.queryByText('كلمة السر')).not.toBeInTheDocument()
    unmount()
    mockApi({ ...algiers(), hasPassword: true })
    await renderWithRouter(
      <SettingsPage section="account" password={<p>كلمة السر</p>} />,
    )
    expect(await screen.findByText('كلمة السر')).toBeInTheDocument()
  })

  it('shows a waiting week-start change: its day picked and the day it applies from', async () => {
    mockApi(
      algiers({
        weekStartDow: 0,
        weekStartNext: { dow: 5, from: '2099-12-26' },
      }),
    )
    await renderPage('areas')
    const week = await screen.findByRole('radiogroup', {
      name: 'يبدأ الأسبوع يوم',
    })
    expect(within(week).getByRole('radio', { name: 'السبت' })).toBeChecked()
    expect(
      screen.getByText(
        'تبدأ الأسابيع من السبت 26 ديسمبر؛ الأيام قبله أسبوع قصير',
      ),
    ).toBeVisible()
  })

  it('stops announcing a week-start change once it applies', async () => {
    mockApi(
      algiers({
        weekStartDow: 0,
        weekStartNext: { dow: 5, from: '2020-12-26' },
      }),
    )
    await renderPage('areas')
    const week = await screen.findByRole('radiogroup', {
      name: 'يبدأ الأسبوع يوم',
    })
    expect(within(week).getByRole('radio', { name: 'السبت' })).toBeChecked()
    expect(screen.queryByText(/أسبوع قصير/)).toBeNull()
  })

  it('saves the theme and shows the sign-in methods', async () => {
    const puts = mockApi()
    await renderPage('account')
    expect(await screen.findByText(/طرق الدخول: Google/)).toBeVisible()
    const group = screen.getByRole('radiogroup', { name: 'المظهر' })
    await userEvent.click(within(group).getByRole('radio', { name: 'داكن' }))
    await waitFor(() => expect(puts).toContainEqual({ theme: 'dark' }))
  })

  it('saves the name, shows the verified badge and signs out through the route', async () => {
    mockApi()
    const patches: unknown[] = []
    server.use(
      http.patch(url('/me'), async ({ request }) => {
        patches.push(await request.json())
        return HttpResponse.json({ data: algiers() })
      }),
    )
    const onSignOut = vi.fn()
    await renderWithRouter(
      <>
        <SettingsPage section="account" onSignOut={onSignOut} />
        <AppToaster />
      </>,
    )
    const name = await screen.findByLabelText('الاسم')
    const save = screen.getByRole('button', { name: 'حفظ الاسم' })
    expect(save).toBeDisabled()
    await userEvent.clear(name)
    await userEvent.type(name, '  سلمى ب  ')
    await userEvent.click(save)
    await waitFor(() => expect(patches).toEqual([{ displayName: 'سلمى ب' }]))
    expect(await screen.findAllByText('حُفظ الاسم')).not.toHaveLength(0)
    expect(screen.getByText('مؤكَّد')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'تسجيل الخروج' }))
    expect(onSignOut).toHaveBeenCalledOnce()
  })

  describe('the picture', () => {
    const picture = new File(['x'], 'me.png', { type: 'image/png' })
    const mockAvatar = (avatarUrl: string | null) => {
      const me = { ...algiers(), avatarUrl }
      mockApi(me)
      const calls: unknown[] = []
      let current = me
      server.use(
        http.get(url('/me'), () => HttpResponse.json({ data: current })),
        http.put(url('/me/avatar'), async ({ request }) => {
          calls.push(await request.json())
          current = { ...me, avatarUrl: `${apiUrl}/v1/avatars/new.jpg` }
          return HttpResponse.json({ data: current })
        }),
        http.delete(url('/me/avatar'), () => {
          calls.push('removed')
          current = { ...me, avatarUrl: null }
          return HttpResponse.json({ data: current })
        }),
      )
      return calls
    }

    it('uploads the picked picture, then offers to change or remove it', async () => {
      vi.spyOn(avatarImage, 'toAvatarJpeg').mockResolvedValue('/9j/')
      const calls = mockAvatar(null)
      await renderPage('account')
      expect(
        await screen.findByRole('button', { name: 'إضافة صورة' }),
      ).toBeVisible()
      expect(screen.queryByRole('button', { name: 'إزالة' })).toBeNull()
      await userEvent.upload(screen.getByLabelText('الصورة'), picture)
      expect(
        await screen.findByRole('button', { name: 'تغيير الصورة' }),
      ).toBeVisible()
      expect(calls).toEqual([{ image: '/9j/' }])
    })

    it('says so when the file is not a picture the browser can read', async () => {
      vi.spyOn(avatarImage, 'toAvatarJpeg').mockRejectedValue(new Error())
      const calls = mockAvatar(null)
      await renderPage('account')
      await userEvent.upload(await screen.findByLabelText('الصورة'), picture)
      expect(
        await screen.findByText(
          'تعذّر فتح هذه الصورة. اختر صورة JPG أو PNG أو WebP.',
        ),
      ).toBeVisible()
      expect(calls).toEqual([])
    })

    it('removes the picture after a confirmation', async () => {
      const calls = mockAvatar('https://example.com/me.jpg')
      await renderPage('account')
      await userEvent.click(
        await screen.findByRole('button', { name: 'إزالة' }),
      )
      const confirm = await screen.findByRole('alertdialog')
      expect(calls).toEqual([])
      await userEvent.click(
        within(confirm).getByRole('button', { name: 'إزالة' }),
      )
      expect(
        await screen.findByRole('button', { name: 'إضافة صورة' }),
      ).toBeVisible()
      expect(calls).toEqual(['removed'])
    })
  })

  it('links the catalogue message to the name field when the rename fails', async () => {
    mockApi()
    server.use(
      http.patch(url('/me'), () =>
        HttpResponse.json(errorFixture('request', 'validation'), {
          status: 422,
        }),
      ),
    )
    await renderPage('account')
    const name = await screen.findByLabelText('الاسم')
    await userEvent.type(name, ' 2')
    await userEvent.click(screen.getByRole('button', { name: 'حفظ الاسم' }))
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'true'))
    expect(name).toHaveAccessibleDescription('راجع ما أدخلته ثم حاول مرة أخرى.')
  })

  it('downloads the JSON export and says the file is ready', async () => {
    mockApi()
    const formats: (string | null)[] = []
    server.use(
      http.get(url('/account/export'), ({ request }) => {
        formats.push(new URL(request.url).searchParams.get('format'))
        return HttpResponse.json({ user: {} })
      }),
    )
    const createObjectURL = vi.fn(() => 'blob:export')
    // jsdom has no object URLs; restored by restoreBrowserGlobals.
    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL = createObjectURL
        static override revokeObjectURL = vi.fn()
      },
    )
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    await renderPage('account')
    await userEvent.click(
      await screen.findByRole('button', { name: 'تصدير JSON' }),
    )
    expect(await screen.findAllByText('جُهّز ملف بياناتك')).not.toHaveLength(0)
    expect(formats).toEqual(['json'])
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
    click.mockRestore()
  })

  it('shows the catalogue message with a retry when the export fails', async () => {
    mockApi()
    let calls = 0
    server.use(
      http.get(url('/account/export'), () => {
        calls += 1
        return HttpResponse.json(errorFixture('app', 'forbidden'), {
          status: 403,
        })
      }),
    )
    await renderPage('account')
    await userEvent.click(
      await screen.findByRole('button', { name: 'تصدير CSV' }),
    )
    const retry = await screen.findByRole('button', { name: 'إعادة المحاولة' })
    // The envelope arrives as a Blob; its catalogue message still shows.
    expect(screen.getByRole('alert')).toHaveTextContent(
      'ليست لديك صلاحية لهذا الإجراء.',
    )
    await userEvent.click(retry)
    await waitFor(() => expect(calls).toBe(2))
  })

  it('starts fresh behind the phrase, then opens onboarding in a new document', async () => {
    mockApi()
    const bodies: unknown[] = []
    server.use(
      http.post(url('/account/start-fresh'), async ({ request }) => {
        bodies.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderPage('account')
    await userEvent.click(
      await screen.findByRole('button', { name: 'ابدأ من جديد' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    const confirm = within(dialog).getByRole('button', {
      name: 'احذف وابدأ من جديد',
    })
    expect(confirm).toBeDisabled()
    await userEvent.type(
      within(dialog).getByLabelText('اكتب «احذف» للتأكيد'),
      'احذف',
    )
    const assign = vi.fn()
    vi.stubGlobal('location', { assign })
    await userEvent.click(confirm)
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/onboarding'))
    vi.unstubAllGlobals()
    expect(bodies).toEqual([{ confirmation: 'احذف' }])
  })

  it('keeps delete disabled until the phrase matches, then clears the cache and lands on /', async () => {
    mockApi()
    const bodies: unknown[] = []
    server.use(
      http.post(url('/account/delete'), async ({ request }) => {
        bodies.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { queryClient, router } = await renderPage('account')
    const clear = vi.spyOn(queryClient, 'clear')
    await userEvent.click(await screen.findByRole('button', { name: 'حذف' }))
    const dialog = await screen.findByRole('alertdialog')
    const confirm = within(dialog).getByRole('button', { name: 'حذف حسابي' })
    const phrase = within(dialog).getByLabelText('اكتب «احذف» للتأكيد')
    expect(confirm).toBeDisabled()
    await userEvent.type(phrase, 'احذ')
    expect(confirm).toBeDisabled()
    await userEvent.type(phrase, 'ف')
    expect(confirm).toBeEnabled()
    await userEvent.click(confirm)
    await waitFor(() => expect(clear).toHaveBeenCalledOnce())
    expect(bodies).toEqual([{ confirmation: 'احذف' }])
    expect(router.state.location.pathname).toBe('/')
  })

  it('keeps the dialog open with the catalogue message when the delete fails', async () => {
    mockApi()
    server.use(
      http.post(url('/account/delete'), () =>
        HttpResponse.json(errorFixture('account', 'confirmationMismatch'), {
          status: 422,
        }),
      ),
    )
    await renderPage('account')
    await userEvent.click(await screen.findByRole('button', { name: 'حذف' }))
    const dialog = await screen.findByRole('alertdialog')
    await userEvent.type(
      within(dialog).getByLabelText('اكتب «احذف» للتأكيد'),
      'احذف',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'حذف حسابي' }),
    )
    expect(
      await within(dialog).findByText('العبارة غير مطابقة. اكتبها كما تظهر.'),
    ).toBeVisible()
  })
})
