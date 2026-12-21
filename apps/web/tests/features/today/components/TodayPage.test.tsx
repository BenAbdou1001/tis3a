import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PlanStatus } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TodayPage } from '@/features/today'
import type { TodayEvening } from '@/features/today'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { todayFixture } from '../../../mocks/fixtures/today'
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
  blockType: vi.fn((block: string) => <p>block type {block}</p>),
  editTask: vi.fn(() => null),
  finishQuestion: null,
  habits: () => null,
  habitCheck: () => null,
  habitDone: () => null,
  evening: vi.fn((_day: TodayEvening) => null),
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
    await renderWithRouter(<TodayPage name="أحمد" {...props} />)
    await screen.findByRole('heading', { level: 1 })
    return props
  }

  it('shows the prayer state in the Maghrib gap at 20:20', async () => {
    await renderAt('20:20')
    const panel = screen.getByRole('region', { name: 'التركيز الآن' })
    expect(within(panel).getByText('المغرب · وقت الصلاة')).toBeVisible()
    expect(
      within(panel).getByText('يبدأ بعد المغرب 20:41 · الدراسة'),
    ).toBeVisible()
    expect(screen.queryByText(/قبل الفجر ·/)).toBeNull()
  })

  it('greets and shows the date and the next prayer', async () => {
    await renderAt('14:20')
    expect(
      screen.getByRole('heading', { level: 1, name: 'مساء الخير، أحمد' }),
    ).toBeVisible()
    expect(screen.getByText('العصر 16:50 · بعد 2 س 30 د')).toBeVisible()
    expect(screen.queryByText('اكتمل اليوم')).toBeNull()
  })

  it('keeps the evening review away before Maghrib', async () => {
    expect((await renderAt('20:05')).evening).not.toHaveBeenCalled()
  })

  it.each([
    ['20:20', false],
    ['22:00', true],
  ])(
    'gives the evening review today at %s (after Isha: %s)',
    async (time, afterIsha) => {
      const { evening } = await renderAt(time)
      expect(evening).toHaveBeenLastCalledWith(
        expect.objectContaining({
          date: '2026-06-18',
          afterIsha,
          prayers: [255, 785, 1010, 1211, 1305],
        }),
      )
      expect(evening.mock.lastCall?.[0].sessions).toHaveLength(3)
    },
  )

  it('marks the day complete once no focus block is left', async () => {
    await renderAt('22:30')
    expect(screen.getByText('اكتمل اليوم')).toBeVisible()
  })

  it('anchors the prayers, puts the now line in the current block and folds the past', async () => {
    const user = userEvent.setup()
    await renderAt('14:20')
    const agenda = screen
      .getByRole('heading', { name: 'بقية يومك' })
      .closest('section')!
    const current = within(agenda)
      .getByRole('button', { name: /^بعد الظهر،/ })
      .closest('[data-current]')!
    expect(within(current as HTMLElement).getByText('الآن 14:20')).toBeVisible()
    expect(within(agenda).getByText('العصر')).toBeVisible()
    expect(within(agenda).getByText('بعد 2 س 30 د')).toBeVisible()

    const past = within(agenda).getByRole('button', {
      name: /في وقت سابق اليوم · جلستان · 1 س 45 د/,
    })
    expect(past).toHaveAttribute('aria-expanded', 'false')
    expect(
      within(agenda).queryByRole('button', { name: /^بعد الفجر،/ }),
    ).toBeNull()
    await user.click(past)
    expect(past).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(agenda).getByRole('button', { name: /^بعد الفجر،/ }),
    ).toBeVisible()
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
    await screen.findByText('الآن 15:49')
    const current = () =>
      screen
        .getByText(/^الآن /)
        .closest('[data-current]')
        ?.querySelector('button')
        ?.getAttribute('aria-label')
    expect(current()).toMatch(/^بعد الظهر،/)
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(screen.getByText('الآن 15:50')).toBeVisible()
    expect(current()).toMatch(/^قبل العصر،/)
  })

  it('opens a session from the agenda', async () => {
    const user = userEvent.setup()
    const props = await renderAt('14:20')
    await user.click(
      screen.getByRole('button', { name: 'العمل · 14:00 · 30 د' }),
    )
    expect(screen.getByText('session dialog s3')).toBeVisible()
    expect(props.session).toHaveBeenCalledWith('s3', expect.any(Function))
  })

  it('opens the block dialog and logs work in a started block', async () => {
    const user = userEvent.setup()
    await renderAt('14:20')
    await user.click(screen.getByRole('button', { name: /^بعد الظهر،/ }))
    const dialog = screen.getByRole('dialog', { name: 'بعد الظهر' })
    expect(within(dialog).getByText('block type after_dhuhr')).toBeVisible()
    await user.click(
      within(dialog).getByRole('button', { name: 'تسجيل عمل هنا' }),
    )
    expect(screen.getByText(/log dialog/)).toHaveTextContent(
      JSON.stringify({ start: 815, end: 950, areaId: areasFixture()[0]!.id }),
    )
  })

  it('keeps the open block dialog in step with Today after a Focus/Rest change', async () => {
    const user = userEvent.setup()
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi()
    const { queryClient } = await renderWithRouter(<TodayPage {...slots()} />)
    await user.click(await screen.findByRole('button', { name: /^قبل العصر،/ }))
    const dialog = screen.getByRole('dialog', { name: 'قبل العصر' })
    expect(within(dialog).getByText('وقت تركيز')).toBeVisible()

    const rest = todayFixture()
    rest.blocks = rest.blocks.map((b) =>
      b.name === 'before_asr' ? { ...b, type: 'rest' } : b,
    )
    server.use(http.get(url('/today'), () => HttpResponse.json({ data: rest })))
    await act(() => queryClient.invalidateQueries({ queryKey: ['today'] }))
    expect(await within(dialog).findByText('راحة')).toBeVisible()
  })

  it('says a block that has not started cannot take work yet', async () => {
    const user = userEvent.setup()
    await renderAt('14:20')
    await user.click(screen.getByRole('button', { name: /^قبل العصر،/ }))
    const dialog = screen.getByRole('dialog', { name: 'قبل العصر' })
    expect(
      within(dialog).getByText(
        'تبدأ هذه الفترة 15:50. سجّل فيها عملًا بعد بدايتها.',
      ),
    ).toBeVisible()
    expect(
      within(dialog).queryByRole('button', { name: 'تسجيل عمل هنا' }),
    ).toBeNull()
  })

  it('shows this week with today’s contribution', async () => {
    await renderAt('14:20')
    const week = screen
      .getByRole('heading', { name: 'هذا الأسبوع' })
      .closest('section')!
    expect(
      within(week).getByText('إطلاق النسخة الأولى من الموقع'),
    ).toBeVisible()
    expect(within(week).getByText('الهدف · 1 من 3 مهام')).toBeVisible()
    expect(within(week).getByText('11 س من 19 س')).toBeVisible()
    expect(
      within(week).getByText('اليوم +2 س 15 د · العمل 1 س 45 د · الدراسة 30 د'),
    ).toBeVisible()
    expect(
      await within(week).findByText('مهمة من الهدف تقدّمت اليوم'),
    ).toBeVisible()
    expect(
      within(week).getByRole('link', { name: 'عرض الأسبوع' }),
    ).toHaveAttribute('href', '/week')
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
    await renderWithRouter(<TodayPage name="أحمد" {...slots()} />)
    const week = (
      await screen.findByRole('heading', { name: 'هذا الأسبوع' })
    ).closest('section')!
    expect(
      await within(week).findByText(
        'اليوم +2 س 15 د · العمل 1 س 45 د · الدراسة 30 د',
      ),
    ).toBeVisible()
  })

  it('asks to plan the week without a plan', async () => {
    await renderAt('14:20', { plan: null })
    expect(screen.getByRole('link', { name: 'تخطيط الأسبوع' })).toHaveAttribute(
      'href',
      '/plan',
    )
    expect(screen.queryByRole('heading', { name: 'هذا الأسبوع' })).toBeNull()
  })

  it('says the day’s blocks are done when none is left', async () => {
    await renderAt('14:20', { blocks: [] })
    expect(screen.getByText('انتهت فترات اليوم.')).toBeVisible()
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
    expect(
      await screen.findByRole('heading', { name: 'بقية يومك' }),
    ).toBeVisible()
  })

  it('offers the wrap-up on the last day of the week', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: at('14:20') })
    mockApi({ date: '2026-06-21' }, { '2026-06-15': 'active' })
    await renderWithRouter(<TodayPage {...slots()} />)
    expect(
      await screen.findByText('ينتهي أسبوعك الليلة. دقيقتان لمراجعته.'),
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
      await screen.findByText(
        'لم تراجع الأسبوع الماضي بعد. دقيقتان لمراجعته وبدء هذا الأسبوع.',
      ),
    ).toBeVisible()
  })
})
