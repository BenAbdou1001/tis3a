import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PlanStatus } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TodayPage } from '@/features/today'
import type { TodayEvening } from '@/features/today'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import type { EveningGuide } from '@/shared/stores/first-week-store'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { timerFixture, todayFixture } from '../../../mocks/fixtures/today'
import { recapFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

function mockApi(
  overrides: Parameters<typeof todayFixture>[0] = {},
  /** Plan status per week start; a week left out has no plan. */
  plans: Record<string, PlanStatus> = {},
) {
  const planCalls = { count: 0 }
  server.use(
    // Monday week start: Sunday is the week's last day.
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/plans/get/:weekStart'), ({ params }) => {
      planCalls.count += 1
      const status = plans[String(params.weekStart)]
      return HttpResponse.json({
        data: status
          ? planFixture({ weekStart: String(params.weekStart), status })
          : null,
      })
    }),
    // Built per request, so `serverNow` follows the faked clock.
    http.get(url('/today'), () =>
      HttpResponse.json({ data: todayFixture(overrides) }),
    ),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.get(url('/tasks/list'), () =>
      HttpResponse.json({
        data: [taskFixture({ id: 'goal-task', isGoal: true })],
      }),
    ),
  )
  return planCalls
}

const slots = () => ({
  logWork: vi.fn((block: unknown) => (
    <p>log dialog {JSON.stringify(block ?? null)}</p>
  )),
  session: vi.fn((id: string) => <p>session dialog {id}</p>),
  finishQuestion: null,
  habits: () => null,
  notes: vi.fn((_areas: unknown, areaId: string | null) => (
    <p>notes of {areaId ?? 'every area'}</p>
  )),
  evening: vi.fn((_day: TodayEvening, _guide: EveningGuide) => null),
  weekShare: (weekStart: string) => <p>share week {weekStart}</p>,
})

/** 18 June 2026 at `time` in Algiers (UTC+1). */
const at = (time: string) => new Date(`2026-06-18T${time}:00+01:00`)

describe('TodayPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  const renderAt = async (
    time: string,
    overrides?: Parameters<typeof todayFixture>[0],
  ) => {
    vi.useFakeTimers({ toFake: ['Date'], now: at(time) })
    mockApi(overrides)
    const props = slots()
    await renderWithRouter(<TodayPage {...props} />)
    await screen.findByRole('heading', { level: 1 })
    return props
  }

  const day = () =>
    screen.getByRole('heading', { name: 'يومك' }).closest('section')!

  it('shows the day by its prayers, with the areas worked on and the planned one ahead', async () => {
    await renderAt('14:20')
    const rows = within(day())
      .getAllByRole('listitem')
      .map((row) => row.textContent)
    // A block over without any work is left out; rest ahead shows, so it can be changed for today.
    expect(rows).toEqual([
      'الفجر04:15',
      'العمل1 س',
      'الدراسة45 د',
      'الظهر13:05',
      'العمل30 د',
      'وقت متاح1 س',
      'العصربعد 2 س 30 د16:50',
      'العملمقترح، 1 س 51 د',
      'راحة1 س',
      'المغرب20:11',
      'الدراسةمقترح، 1 س 4 د',
      'العشاء21:45',
      'راحة1 س 45 د',
    ])
    expect(within(day()).getByText('ركّزت 2 س 15 د')).toBeVisible()
    expect(day().querySelector('[data-current]')).toHaveAccessibleName(
      'بعد الظهر، العمل 30 د',
    )
  })

  it('marks the prayer whose time it is', async () => {
    await renderAt('20:20')
    expect(within(day()).getByText('المغرب').closest('li')).toHaveTextContent(
      'المغربالآن20:11',
    )
    expect(day().querySelector('[data-current]')).toBeNull()
  })

  it('works with nothing filled in: no plan, areas, sessions or habits', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi({
      plan: null,
      sessionsToday: [],
      blocks: todayFixture().blocks.map((b) => ({ ...b, areaId: null })),
    })
    server.use(
      http.get(url('/areas/list'), () => HttpResponse.json({ data: [] })),
      http.get(url('/tasks/list'), () => HttpResponse.json({ data: [] })),
    )
    await renderWithRouter(<TodayPage {...slots()} />)
    await screen.findByRole('heading', { name: 'يومك' })
    expect(within(day()).getByText('لم تُسجَّل جلسات بعد')).toBeVisible()
    expect(within(day()).getAllByText('وقت متاح').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'ابدأ' })).toBeEnabled()
    expect(
      within(screen.getByRole('list', { name: 'مجالاتك' })).getAllByRole(
        'button',
      ),
    ).toHaveLength(1)
    expect(
      await screen.findByRole('link', { name: 'تخطيط الأسبوع' }),
    ).toHaveAttribute('href', '/plan')
  })

  it('gives the notes the area being worked on, else every area', async () => {
    const { unmount } = await (async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
      mockApi({ timer: timerFixture() })
      return renderWithRouter(<TodayPage {...slots()} />)
    })()
    expect(await screen.findByText(`notes of ${WORK_ID}`)).toBeVisible()
    unmount()
    await renderAt('14:20')
    expect(screen.getByText('notes of every area')).toBeVisible()
  })

  it('moves to the next block when the minute ticks past a boundary', async () => {
    // Faked timeouts move the minute tick; the clock still runs so the fetch completes.
    vi.useFakeTimers({
      toFake: ['Date', 'setTimeout', 'clearTimeout'],
      now: at('15:49'),
      shouldAdvanceTime: true,
    })
    mockApi()
    await renderWithRouter(<TodayPage {...slots()} />)
    await screen.findByRole('heading', { name: 'يومك' })
    const current = () => day().querySelector('[data-current]')
    expect(current()).toHaveAccessibleName(/بعد الظهر/)
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(current()).toHaveAccessibleName(/قبل العصر/)
  })

  it('opens a session from its block', async () => {
    const user = userEvent.setup()
    const props = await renderAt('14:20')
    await user.click(within(day()).getByRole('button', { name: /بعد الظهر،/ }))
    await user.click(
      screen.getByRole('button', { name: 'العمل · 14:00 · 30 د' }),
    )
    expect(screen.getByText('session dialog s3')).toBeVisible()
    expect(props.session).toHaveBeenCalledWith('s3', expect.any(Function))
  })

  it.each([
    ['20:05', false, false],
    ['20:20', true, false],
    ['22:00', true, true],
  ])(
    'gives the evening review today at %s (after Maghrib: %s, after Isha: %s)',
    async (time, afterMaghrib, afterIsha) => {
      const { evening } = await renderAt(time)
      expect(evening).toHaveBeenLastCalledWith(
        expect.objectContaining({
          date: '2026-06-18',
          afterMaghrib,
          afterIsha,
        }),
        expect.objectContaining({ from: null }),
      )
      expect(evening.mock.lastCall?.[0].sessions).toHaveLength(3)
    },
  )

  it('opens the panel of a block over: its work to correct or add, nothing to divide', async () => {
    const user = userEvent.setup()
    await renderAt('14:20')
    await user.click(screen.getByRole('button', { name: /^قبل الظهر،/ }))
    const panel = within(screen.getByRole('dialog', { name: 'قبل الظهر' }))
    expect(panel.getByText('من 12:05 إلى 13:05')).toBeVisible()
    expect(
      panel.getByRole('button', { name: 'الدراسة · 12:10 · 45 د' }),
    ).toBeVisible()
    expect(panel.queryByText('أضف إلى هذه الفترة')).toBeNull()
    expect(panel.queryByRole('button', { name: /^ابدأ/ })).toBeNull()

    await user.click(panel.getByRole('button', { name: 'إضافة عمل نسيته' }))
    expect(screen.getByText(/log dialog/)).toHaveTextContent(
      JSON.stringify({ start: 725, end: 785, areaId: STUDY_ID }),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps the name of an area archived today from its sessions', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi()
    server.use(
      http.get(url('/areas/list'), () =>
        HttpResponse.json({
          data: areasFixture().filter((area) => area.id !== STUDY_ID),
        }),
      ),
    )
    await renderWithRouter(<TodayPage {...slots()} />)
    await screen.findByRole('heading', { name: 'يومك' })
    expect(
      within(day()).getByRole('button', { name: /الدراسة.*45 د/ }),
    ).toBeVisible()
  })

  it('says so when today has no blocks', async () => {
    await renderAt('14:20', { blocks: [] })
    expect(screen.getByText('لا فترات اليوم.')).toBeVisible()
  })

  it('shows the pending state while Today loads', async () => {
    mockApi()
    server.use(http.get(url('/today'), () => new Promise(() => {})))
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(
      screen.getByRole('status', { name: 'جارٍ التنفيذ…' }),
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('shows the catalogue message with a retry when Today fails', async () => {
    const user = userEvent.setup()
    mockApi()
    let fail = true
    server.use(
      http.get(url('/today'), () =>
        fail
          ? HttpResponse.json(errorFixture('users', 'settingsIncomplete'), {
              status: 422,
            })
          : HttpResponse.json({ data: todayFixture() }),
      ),
    )
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(await screen.findByRole('alert')).toBeVisible()
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByRole('heading', { name: 'يومك' })).toBeVisible()
  })

  it('offers the wrap-up on the last day of the week', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi({ date: '2026-06-21' }, { '2026-06-15': 'active' })
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(
      await screen.findByRole('heading', { name: 'ينتهي أسبوعك الليلة' }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'مراجعة الأسبوع' }),
    ).toHaveAttribute('href', '/wrapup')
  })

  it('hides the wrap-up before the last day and once the week is wrapped', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    const planCalls = mockApi(
      { date: '2026-06-21' },
      { '2026-06-15': 'wrapped' },
    )
    const { unmount } = await renderWithRouter(<TodayPage {...slots()} />)
    await screen.findByRole('heading', { level: 1 })
    // Last week's plan and this week's.
    await vi.waitFor(() => expect(planCalls.count).toBe(2))
    expect(screen.queryByRole('link', { name: 'مراجعة الأسبوع' })).toBeNull()
    unmount()

    mockApi()
    await renderWithRouter(<TodayPage {...slots()} />)
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('link', { name: 'مراجعة الأسبوع' })).toBeNull()
  })

  it("offers last week's wrap-up while it is still open", async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi({}, { '2026-06-08': 'active', '2026-06-15': 'active' })
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(
      await screen.findByRole('heading', {
        name: 'أسبوعك الماضي ما زال مفتوحًا',
      }),
    ).toBeVisible()
  })

  it('leads the first review from the button of the card', async () => {
    Element.prototype.scrollIntoView = () => {}
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi({ date: '2026-06-21' }, { '2026-06-15': 'active' })
    useFirstWeekStore
      .getState()
      .update(meFixture().id, { review: '2026-06-17', today: 'session' })
    const user = userEvent.setup()
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(await screen.findByText('انتهى أسبوعك الأول')).toBeVisible()
    // The guide of the first session gives way.
    expect(useFirstWeekStore.getState().week.today).toBeNull()
    await user.click(screen.getByRole('button', { name: 'أكمل لاحقًا' }))
    await waitFor(() =>
      expect(screen.queryByText('انتهى أسبوعك الأول')).toBeNull(),
    )
    window.sessionStorage.clear()
    useFirstWeekStore.getState().reset()
  })

  it('offers the image of the week once it is wrapped up', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi({ date: '2026-06-21' }, { '2026-06-15': 'wrapped' })
    server.use(
      http.get(url('/weeks/recap/2026-06-15'), () =>
        HttpResponse.json({ data: recapFixture({ weekStart: '2026-06-15' }) }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(await screen.findByText('10 س من التركيز')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'مشاركة الأسبوع' }))
    expect(screen.getByText('share week 2026-06-15')).toBeVisible()
  })

  describe('the first week', () => {
    const { update, reset } = useFirstWeekStore.getState()
    const USER = meFixture().id
    const moment = () => useFirstWeekStore.getState().week.today
    const noAreas = () =>
      server.use(
        http.get(url('/areas/list'), () => HttpResponse.json({ data: [] })),
      )
    beforeEach(() => {
      Element.prototype.scrollIntoView = () => {}
    })
    afterEach(reset)

    it('offers the first plan to someone who has none', async () => {
      mockApi()
      noAreas()
      await renderWithRouter(<TodayPage {...slots()} />)
      expect(
        await screen.findByRole('link', { name: 'رتّب أسبوعك' }),
      ).toHaveAttribute('href', '/plan')
    })

    it('says how far a plan left for later is', async () => {
      mockApi()
      update(USER, { step: 3 })
      await renderWithRouter(<TodayPage {...slots()} />)
      expect(
        await screen.findByText('وصلت إلى الخطوة 3 من 5، وما أدخلته محفوظ.'),
      ).toBeVisible()
      expect(
        screen.getByRole('link', { name: 'أكمل الترتيب' }),
      ).toHaveAttribute('href', '/plan')
    })

    it('offers nothing once the week is planned, on any device', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
      const calls = mockApi({}, { '2026-06-15': 'active' })
      update(USER, { step: 3 })
      await renderWithRouter(<TodayPage {...slots()} />)
      await screen.findByRole('heading', { name: 'يومك' })
      await waitFor(() => expect(calls.count).toBeGreaterThan(1))
      expect(screen.queryByRole('link', { name: 'أكمل الترتيب' })).toBeNull()
    })

    it('says when the week starts while only next week is planned', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
      mockApi({ plan: null }, { '2026-06-22': 'active' })
      await renderWithRouter(<TodayPage {...slots()} />)
      expect(
        await screen.findByRole('link', { name: 'أسبوعك يبدأ الاثنين' }),
      ).toHaveAttribute('href', '/week')
      expect(screen.queryByRole('link', { name: 'تخطيط الأسبوع' })).toBeNull()
    })

    it('leads to the first session, then shows its colour in the day', async () => {
      const user = userEvent.setup()
      mockApi()
      update(USER, { today: 'session' })
      const { queryClient } = await renderWithRouter(<TodayPage {...slots()} />)
      expect(
        await screen.findByRole('heading', { name: 'والآن، أول جلسة' }),
      ).toBeVisible()

      mockApi({ timer: timerFixture() })
      await act(() => queryClient.invalidateQueries({ queryKey: ['today'] }))
      expect(
        await screen.findByRole('heading', { name: 'ظهر لونك في يومك' }),
      ).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'حسنًا' }))
      expect(moment()).toBe('home')
      await waitFor(() => expect(moment()).toBeNull(), { timeout: 3000 })
    })

    it('hands the evening its guide, and keeps what that says', async () => {
      mockApi()
      update(USER, { evening: '2026-06-18', today: 'session' })
      const page = slots()
      await renderWithRouter(<TodayPage {...page} />)
      await screen.findByRole('heading', { name: 'يومك' })
      const guide = () => page.evening.mock.lastCall?.[1]
      await waitFor(() => expect(guide()?.from).toBe('2026-06-18'))
      expect(guide()?.slot).toBeInTheDocument()
      act(() => guide()?.update({ today: null }))
      expect(useFirstWeekStore.getState().week).toMatchObject({
        today: null,
        evening: '2026-06-18',
      })
    })

    it('never guides another user of this browser', async () => {
      mockApi()
      update('another-user', { step: 3, today: 'session' })
      await renderWithRouter(<TodayPage {...slots()} />)
      await screen.findByRole('heading', { name: 'يومك' })
      expect(screen.queryByText('والآن، أول جلسة')).toBeNull()
      expect(screen.queryByRole('link', { name: 'أكمل الترتيب' })).toBeNull()
    })
  })
})
