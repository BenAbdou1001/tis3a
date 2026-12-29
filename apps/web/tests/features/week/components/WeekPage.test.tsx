import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { WeekDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WeekPage } from '@/features/week'
import type {
  WeekNotesInput,
  WeekPeriodInput,
  WeekRebalanceActions,
  WeekRebalanceInput,
  WeekSession,
  WeekStartInput,
  WeekTask,
} from '@/features/week'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import {
  GOAL_TASK_ID,
  weekAreaFixture,
  weekBlockFixture,
  weekDtoFixture,
} from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const WEEK = '2026-12-14'
const HEALTH_ID = '1b2c3d4e-5f60-4a71-8b92-c3d4e5f60718'

function mockApi(week: WeekDto | (() => Response | Promise<Response>)) {
  const me = meFixture()
  server.use(
    http.get(url('/me'), () =>
      HttpResponse.json({
        data: {
          ...me,
          settings: { ...me.settings, timezone: 'Africa/Algiers' },
        },
      }),
    ),
    http.get(url(`/weeks/get/${WEEK}`), () =>
      typeof week === 'function' ? week() : HttpResponse.json({ data: week }),
    ),
    http.get(url('/plans/get/:weekStart'), () =>
      HttpResponse.json({ data: null }),
    ),
    // Health is outside the plan.
    http.get(url('/areas/list'), () =>
      HttpResponse.json({
        data: [
          ...areasFixture(),
          { ...areasFixture()[0]!, id: HEALTH_ID, name: 'الصحة' },
        ],
      }),
    ),
  )
}

/** Stand-ins for the other features: each says what it was given. */
const slots = () => ({
  rebalance: vi.fn(
    (input: WeekRebalanceInput, actions: WeekRebalanceActions) => (
      <div>
        {actions.guide ? (
          <button type="button" onClick={actions.guide.onLater}>
            practise later
          </button>
        ) : null}
        <p>rebalance {input.areas.length}</p>
        <button type="button" onClick={actions.onClose}>
          close rebalance
        </button>
      </div>
    ),
  ),
  editArea: vi.fn(
    (
      areaId: string | undefined,
      { onSaved, onClose }: { onClose: () => void; onSaved?: () => void },
    ) => (
      <button
        type="button"
        onClick={() => {
          onSaved?.()
          onClose()
        }}
      >
        save area {areaId ?? 'new'}
      </button>
    ),
  ),
  editTask: vi.fn((task: WeekTask) => <p>task editor {task.title}</p>),
  addGoalTask: vi.fn(() => <p>goal task editor</p>),
  logWork: vi.fn((date: string) => <p>log work {date}</p>),
  session: vi.fn((session: WeekSession) => <p>session {session.id}</p>),
  start: vi.fn(({ areaId, quiet }: WeekStartInput) => (
    <p>
      start {areaId ?? 'any'} {quiet ? 'quiet' : 'loud'}
    </p>
  )),
  notes: vi.fn(({ areaId }: WeekNotesInput) => (
    <p>notes {areaId ?? 'general'}</p>
  )),
  period: vi.fn(
    ({
      date,
      name,
      block,
      minute,
      sessions,
      onSession,
      onLog,
    }: WeekPeriodInput) => (
      <div>
        <p>
          period {date} {name} from {minute}, {block ? 'open' : 'over'}
        </p>
        {sessions.map(({ id }) => (
          <button key={id} type="button" onClick={() => onSession(id)}>
            open {id}
          </button>
        ))}
        {onLog ? (
          <button type="button" onClick={onLog}>
            log here
          </button>
        ) : null}
      </div>
    ),
  ),
  habits: vi.fn((today: string) => <p>habits {today}</p>),
})

async function renderPage(
  week: Parameters<typeof mockApi>[0] = weekDtoFixture(),
) {
  mockApi(week)
  const props = slots()
  await renderWithRouter(
    <>
      <WeekPage week={WEEK} {...props} />
      <AppToaster />
    </>,
  )
  return props
}

/** Work planned after Dhuhr every day. */
const arrangedWeek = () =>
  weekDtoFixture({
    days: weekDtoFixture().days.map((day) => ({
      ...day,
      blocks: [weekBlockFixture({ areaId: WORK_ID })],
    })),
  })

const tab = (name: RegExp) => screen.findByRole('tab', { name })
/** Wednesday 16 December 2026, the third day of the week, in Algiers. */
const at = (time: string) =>
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${time}+01:00`) })

describe('WeekPage', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    at('2026-12-16T10:00:00')
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  const onDesktop = () =>
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(min-width: 64rem)',
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))

  it('opens on the whole week: hours, what is left, the goal and its tasks', async () => {
    await renderPage()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'هذا الأسبوع' }),
    ).toBeVisible()
    expect(screen.getByText('14 – 20 ديسمبر')).toBeVisible()
    expect(await tab(/^كل الأسبوع/)).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('img', { name: 'سجّلت 11 س من 19 س' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'بقي 8 س' })).toBeVisible()
    expect(screen.getByText('إطلاق النسخة الأولى من الموقع')).toBeVisible()
    expect(
      screen.getByRole('checkbox', { name: 'إنجاز «إطلاق الصفحة»' }),
    ).not.toBeChecked()
    expect(screen.getByText('start any loud')).toBeVisible()
    expect(screen.getByText('notes general')).toBeVisible()
    expect(screen.getByText('habits 2026-12-16')).toBeVisible()
    // This week: no way back to it, and the wrap-up waits for the last day.
    expect(
      screen.queryByRole('link', { name: 'الرجوع إلى هذا الأسبوع' }),
    ).toBeNull()
    expect(screen.queryByRole('link', { name: 'مراجعة الأسبوع' })).toBeNull()
  })

  it('has a page for each area with its tasks, notes and start', async () => {
    const user = userEvent.setup()
    await renderPage()
    // Health has no points and no work this week: no tab for it.
    await tab(/^كل الأسبوع/)
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    await user.click(await tab(/^العمل/))
    expect(screen.getByRole('heading', { name: 'مهام العمل' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'تصميم الشعار' })).toBeVisible()
    // Done tasks are in the whole list only.
    expect(screen.queryByText('كتابة النص')).toBeNull()
    expect(screen.getByText(`notes ${WORK_ID}`)).toBeVisible()
    expect(screen.getByText(`start ${WORK_ID} loud`)).toBeVisible()
  })

  it('shows three tasks and keeps the rest in a list where one can be added', async () => {
    const user = userEvent.setup()
    let body: unknown
    await renderPage(
      weekDtoFixture({
        areas: [
          weekAreaFixture({
            tasks: Array.from({ length: 5 }, (_, i) =>
              taskFixture({
                id: `t${i}`,
                title: `مهمة ${i}`,
                // The first one waits for another week, so the others come before it.
                thisWeek: i !== 0,
              }),
            ),
          }),
        ],
      }),
    )
    server.use(
      http.post(url('/tasks/create'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: taskFixture() })
      }),
    )
    await user.click(await tab(/^العمل/))
    const names = () =>
      screen
        .getAllByRole('checkbox')
        .map((box) => box.getAttribute('aria-label'))
    expect(names()).toEqual([
      'إنجاز «مهمة 1»',
      'إنجاز «مهمة 2»',
      'إنجاز «مهمة 3»',
    ])
    await user.click(screen.getByRole('button', { name: 'عرض الكل (5)' }))
    const list = within(await screen.findByRole('dialog'))
    expect(list.getAllByRole('checkbox')).toHaveLength(5)
    await user.type(list.getByLabelText('مهمة جديدة'), '  اتصال  {Enter}')
    await waitFor(() =>
      expect(body).toMatchObject({ title: 'اتصال', areaId: WORK_ID }),
    )
    await waitFor(() =>
      expect(list.getByLabelText('مهمة جديدة')).toHaveValue(''),
    )
  })

  it('marks a task done at once and saves it, with a way back', async () => {
    const user = userEvent.setup()
    const bodies: unknown[] = []
    await renderPage()
    const box = await screen.findByRole('checkbox', {
      name: 'إنجاز «إطلاق الصفحة»',
    })
    server.use(
      http.put(url(`/tasks/update/${GOAL_TASK_ID}`), async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ data: taskFixture({ id: GOAL_TASK_ID }) })
      }),
      // The refetch does not answer: what shows is the page's own change.
      http.get(
        url(`/weeks/get/${WEEK}`),
        () => new Promise<Response>(() => {}),
      ),
    )
    await user.click(box)
    expect(await screen.findByText('أُنجزت كل المهام.')).toBeVisible()
    await user.click(
      (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!,
    )
    await waitFor(() =>
      expect(bodies).toEqual([{ done: true }, { done: false }]),
    )
  })

  it('opens a task, and adds a goal task through the editor', async () => {
    const user = userEvent.setup()
    await renderPage()
    await user.click(
      await screen.findByRole('button', { name: 'إطلاق الصفحة' }),
    )
    expect(screen.getByText('task editor إطلاق الصفحة')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'أضف مهمة' }))
    expect(screen.getByText('goal task editor')).toBeVisible()
  })

  it('rebalances in the place of the page, with the areas outside the plan too', async () => {
    const user = userEvent.setup()
    const props = await renderPage()
    await user.click(await tab(/^العمل/))
    await user.click(
      screen.getAllByRole('button', { name: 'إعادة التوازن' })[0]!,
    )
    expect(screen.getByText('rebalance 3')).toBeVisible()
    expect(props.rebalance.mock.lastCall?.[0]).toEqual({
      weekStart: WEEK,
      lastDay: '2026-12-20',
      targetMinutes: 1140,
      areas: [
        expect.objectContaining({ id: WORK_ID, points: 6, inPlan: true }),
        expect.objectContaining({ id: STUDY_ID, points: 3, inPlan: true }),
        {
          id: HEALTH_ID,
          name: 'الصحة',
          swatch: 'violet',
          points: 0,
          loggedMinutes: 0,
          inPlan: false,
        },
      ],
    })
    expect(await tab(/^العمل/)).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'close rebalance' }))
    // The keyboard goes on from the page.
    expect(screen.getByRole('heading', { name: 'بقي 8 س' })).toHaveFocus()
  })

  it('opens on the rebalance when a link asks for it', async () => {
    mockApi(weekDtoFixture())
    await renderWithRouter(<WeekPage {...slots()} opensRebalance />)
    expect(await screen.findByText('rebalance 3')).toBeVisible()
  })

  it('takes a new area to the rebalance for its first point', async () => {
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('button', { name: 'مجال جديد' }))
    await user.click(screen.getByRole('button', { name: 'save area new' }))
    expect(screen.getByText('rebalance 3')).toBeVisible()
  })

  it('edits the area in view', async () => {
    const user = userEvent.setup()
    await renderPage()
    await user.click(await tab(/^العمل/))
    await user.click(screen.getByRole('button', { name: 'تعديل العمل' }))
    await user.click(
      screen.getByRole('button', { name: `save area ${WORK_ID}` }),
    )
    expect(screen.queryByText(/^rebalance/)).toBeNull()
  })

  it('says what the last rebalance moved', async () => {
    await renderPage(
      weekDtoFixture({
        plan: planFixture({
          rebalances: [
            {
              effectiveDate: '2026-12-16',
              appliedAt: '2026-12-16T13:05:00.000Z',
              before: { [WORK_ID]: 6, [STUDY_ID]: 3 },
              after: { [WORK_ID]: 4, [STUDY_ID]: 5 },
            },
          ],
        }),
      }),
    )
    expect(
      (await screen.findAllByText('الأربعاء: العمل 6←4، الدراسة 3←5'))[0],
    ).toBeVisible()
  })

  describe('calendar', () => {
    it('is a table of days and blocks on desktop: done, planned, and empty days', async () => {
      onDesktop()
      await renderPage(arrangedWeek())
      const table = within(await screen.findByRole('table'))
      expect(
        table.getAllByRole('columnheader').map((head) => head.textContent),
      ).toEqual(['الفجر بعد الفجر', 'الظهر بعد الظهر'])
      const row = (name: RegExp) =>
        within(table.getByRole('rowheader', { name }).closest('tr')!)
      expect(
        row(/^الاثنين/).getByRole('button', {
          name: 'الاثنين، بعد الفجر: العمل 1 س 30 د أنجزته',
        }),
      ).toBeVisible()
      expect(row(/^الثلاثاء/).getByText('لا شيء مسجّل')).toBeVisible()
      expect(
        row(/^اليوم/).getByRole('button', {
          name: 'الأربعاء، بعد الظهر: العمل 2 س مخطط له',
        }),
      ).toBeVisible()
    })

    it('logs work on an empty day that is over', async () => {
      const user = userEvent.setup()
      onDesktop()
      await renderPage(arrangedWeek())
      await user.click(
        await screen.findByRole('button', { name: 'تسجيل عمل يوم الثلاثاء' }),
      )
      expect(screen.getByText('log work 2026-12-15')).toBeVisible()
    })

    it('opens a period, and from it a session or the log', async () => {
      const user = userEvent.setup()
      onDesktop()
      await renderPage(arrangedWeek())
      const monday = await screen.findByRole('button', {
        name: /^الاثنين، بعد الفجر/,
      })
      await user.click(monday)
      // A period that is over has nothing left to plan.
      expect(
        await screen.findByText('period 2026-12-14 after_fajr from 1440, over'),
      ).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'open s1' }))
      expect(screen.getByText('session s1')).toBeVisible()
      await user.click(monday)
      await user.click(await screen.findByRole('button', { name: 'log here' }))
      expect(screen.getByText('log work 2026-12-14')).toBeVisible()
    })

    it('plans a coming day, and logs nothing on it', async () => {
      const user = userEvent.setup()
      onDesktop()
      await renderPage(arrangedWeek())
      await user.click(
        await screen.findByRole('button', { name: /^الخميس، بعد الظهر/ }),
      )
      expect(
        await screen.findByText('period 2026-12-17 after_dhuhr from 0, open'),
      ).toBeVisible()
      expect(screen.queryByRole('button', { name: 'log here' })).toBeNull()
    })

    it('shows one day on phones, today first, chosen by its name', async () => {
      const user = userEvent.setup()
      await renderPage(arrangedWeek())
      expect(
        await screen.findByRole('heading', { name: 'اليوم، الأربعاء' }),
      ).toBeVisible()
      expect(screen.queryByRole('table')).toBeNull()
      const monday = screen.getByRole('button', { name: 'الاثنين 14 ديسمبر' })
      await user.click(monday)
      expect(monday).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('heading', { name: 'الاثنين' })).toBeVisible()
      expect(screen.getByText('سجّلت 2 س')).toBeVisible()
    })
  })

  it('asks for the wrap-up of last week while it is open, before anything else', async () => {
    const asked: unknown[] = []
    mockApi(weekDtoFixture({ plan: null, areas: [] }))
    server.use(
      http.get(url('/plans/get/:weekStart'), ({ params }) => {
        asked.push(params.weekStart)
        return HttpResponse.json({
          data:
            params.weekStart === '2026-12-07'
              ? planFixture({ weekStart: '2026-12-07', status: 'active' })
              : null,
        })
      }),
    )
    await renderWithRouter(<WeekPage week={WEEK} {...slots()} />)
    expect(
      await screen.findByRole('heading', {
        name: 'أسبوعك الماضي ما زال مفتوحًا',
      }),
    ).toBeVisible()
    expect(asked).toContain('2026-12-07')
    expect(
      screen.getByRole('link', { name: 'مراجعة الأسبوع' }),
    ).toHaveAttribute('href', '/wrapup')
    // The one loud button is the wrap-up.
    expect(screen.getByRole('link', { name: 'خطّط أسبوعك' })).toHaveAttribute(
      'data-variant',
      'outline',
    )
  })

  it('asks for the wrap-up on the last day, as the one loud button', async () => {
    at('2026-12-20T10:00:00')
    await renderPage()
    expect(
      await screen.findByRole('heading', { name: 'ينتهي أسبوعك اليوم' }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'مراجعة الأسبوع' }),
    ).toHaveAttribute('href', '/wrapup')
    expect(screen.getByText('start any quiet')).toBeVisible()
  })

  it('only reads a past week', async () => {
    const user = userEvent.setup()
    onDesktop()
    await renderPage(weekDtoFixture({ isCurrent: false, isPast: true }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'الأسبوع 51' }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'الرجوع إلى هذا الأسبوع' }),
    ).toBeVisible()
    for (const name of ['إعادة التوازن', 'مجال جديد', 'أضف مهمة']) {
      expect(screen.queryByRole('button', { name })).toBeNull()
    }
    expect(screen.queryByRole('button', { name: /^تسجيل عمل/ })).toBeNull()
    expect(screen.queryByText(/^(notes|habits|start)/)).toBeNull()
    // What was done in it.
    await user.click(await tab(/^العمل/))
    expect(screen.getByText('كتابة النص')).toBeVisible()
    expect(screen.queryByText('تصميم الشعار')).toBeNull()
  })

  it('leads to the plan when this week has none', async () => {
    await renderPage(weekDtoFixture({ plan: null, areas: [] }))
    expect(
      await screen.findByRole('link', { name: 'خطّط أسبوعك' }),
    ).toHaveAttribute('href', '/plan')
    expect(screen.queryByRole('button', { name: 'إعادة التوازن' })).toBeNull()
  })

  describe('while only next week is planned', () => {
    const NEXT = '2026-12-21'
    const render = async (week?: string) => {
      mockApi(weekDtoFixture({ plan: null, areas: [] }))
      server.use(
        http.get(url(`/plans/get/${NEXT}`), () =>
          HttpResponse.json({ data: planFixture({ weekStart: NEXT }) }),
        ),
        http.get(url(`/weeks/get/${NEXT}`), () =>
          HttpResponse.json({
            data: weekDtoFixture({ weekStart: NEXT, isCurrent: false }),
          }),
        ),
      )
      await renderWithRouter(<WeekPage week={week} {...slots()} />)
    }

    it('opens on it, with a way back to this week', async () => {
      await render()
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'الأسبوع التالي',
        }),
      ).toBeVisible()
      expect(await tab(/^العمل/)).toBeVisible()
      expect(
        screen.getByRole('link', { name: 'الرجوع إلى هذا الأسبوع' }),
      ).toHaveAttribute('href', `/week?week=${WEEK}`)
    })

    it('leads there from this week, and asks for no second plan', async () => {
      await render(WEEK)
      expect(
        await screen.findByRole('link', { name: 'افتح الخطة' }),
      ).toHaveAttribute('href', `/week?week=${NEXT}`)
      expect(screen.queryByRole('link', { name: 'خطّط أسبوعك' })).toBeNull()
    })
  })

  it('stops at the next week', async () => {
    await renderPage(
      weekDtoFixture({ isCurrent: false, plan: null, areas: [] }),
    )
    expect(await screen.findByText('تُخطَّط الأسابيع في المراجعة.')).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'الأسبوع التالي' }),
    ).toBeDisabled()
  })

  it('shows a skeleton while loading', async () => {
    await renderPage(() => new Promise<Response>(() => {}))
    expect(
      screen.getByRole('status', { name: 'جارٍ التنفيذ…' }),
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('shows the catalogue message and retries after an error', async () => {
    const user = userEvent.setup()
    let fail = true
    await renderPage(() =>
      fail
        ? HttpResponse.json(errorFixture('plans', 'weekInvalid'), {
            status: 422,
          })
        : HttpResponse.json({ data: weekDtoFixture() }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'خطّط لهذا الأسبوع أو للأسبوع القادم فقط.',
    )
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(
      await screen.findByRole('heading', { name: 'بقي 8 س' }),
    ).toBeVisible()
  })

  describe('when an area falls behind', () => {
    const USER = meFixture().id
    const offered = () => useFirstWeekStore.getState().week.offered
    const offer = 'هل نخفّف عن الدراسة هذا الأسبوع؟'
    beforeEach(() => {
      Element.prototype.scrollIntoView = () => {}
    })
    afterEach(() => useFirstWeekStore.getState().reset())
    /** Study had 4 hours on Monday and Tuesday, and got none. */
    const missedWeek = () =>
      weekDtoFixture({
        days: weekDtoFixture().days.map((day) => ({
          ...day,
          blocks: [weekBlockFixture({ areaId: STUDY_ID, plannedMinutes: 120 })],
        })),
      })

    it('offers the rebalance, and leaves it for the week when asked to', async () => {
      const user = userEvent.setup()
      await renderPage(missedWeek())
      expect(await screen.findByText(offer)).toBeVisible()
      expect(screen.getByText(/^مرّ من مواعيده 4 س بلا جلسة/)).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'اتركه كما هو' }))
      expect(screen.queryByText(offer)).toBeNull()
      expect(offered()).toBe(WEEK)
    })

    it('is answered by a look at the rebalance, which is not practised', async () => {
      const user = userEvent.setup()
      await renderPage(missedWeek())
      await screen.findByText(offer)
      await user.click(
        screen.getAllByRole('button', { name: 'إعادة التوازن' })[0]!,
      )
      expect(screen.queryByText('practise later')).toBeNull()
      await user.click(screen.getByRole('button', { name: 'close rebalance' }))
      expect(screen.queryByText(offer)).toBeNull()
      expect(offered()).toBe(WEEK)
    })

    it('says nothing once answered, nor on the last day', async () => {
      useFirstWeekStore.getState().update(USER, { offered: WEEK })
      await renderPage(missedWeek())
      await screen.findByRole('heading', { name: 'بقي 8 س' })
      expect(screen.queryByText(offer)).toBeNull()
      cleanup()
      useFirstWeekStore.getState().reset()
      at('2026-12-20T10:00:00')
      await renderPage(missedWeek())
      await screen.findByRole('link', { name: 'مراجعة الأسبوع' })
      expect(screen.queryByText(offer)).toBeNull()
    })
  })

  describe('on the first visit', () => {
    const USER = meFixture().id
    const waits = () => useFirstWeekStore.getState().week.weekGuide
    beforeEach(() => {
      Element.prototype.scrollIntoView = () => {}
      useFirstWeekStore.getState().update(USER, { weekGuide: 'all' })
    })
    afterEach(() => useFirstWeekStore.getState().reset())
    const press = async (
      user: ReturnType<typeof userEvent.setup>,
      name: string,
    ) => user.click(await screen.findByRole('button', { name }))

    it('shows the points, their times and a rebalance to practise, once', async () => {
      const user = userEvent.setup()
      await renderPage(arrangedWeek())
      expect(await screen.findByText('هذه نقاطك التسع')).toBeVisible()
      expect(
        screen.getByText(/^كل نقطة نحو 2 س.* اضغط على العمل/),
      ).toBeVisible()
      expect(screen.queryByRole('button', { name: 'التالي' })).toBeNull()
      await user.click(await tab(/^العمل/))
      expect(await screen.findByText(/^العمل: 6 نقاط، نحو/)).toBeVisible()
      await press(user, 'التالي')
      expect(await screen.findByText('وهذا موعدها بين الصلوات')).toBeVisible()
      await press(user, 'التالي')
      expect(await screen.findByText('وإن تغيّر أسبوعك؟')).toBeVisible()
      expect(await tab(/^كل الأسبوع/)).toHaveAttribute('aria-selected', 'true')
      await user.click(
        screen.getAllByRole('button', { name: 'إعادة التوازن' })[0]!,
      )
      expect(screen.getByText('practise later')).toBeVisible()
      expect(screen.queryByText('وإن تغيّر أسبوعك؟')).toBeNull()
      await press(user, 'close rebalance')
      expect(
        await screen.findByText('تسع نقاط دائمًا، وأنت تحرّكها'),
      ).toBeVisible()
      // The next one is the user's own.
      await user.click(
        screen.getAllByRole('button', { name: 'إعادة التوازن' })[0]!,
      )
      expect(screen.queryByText('practise later')).toBeNull()
      await press(user, 'close rebalance')
      await press(user, 'حسنًا')
      expect(waits()).toBeNull()
      expect(
        screen.queryByRole('region', { name: 'الخطوة التالية' }),
      ).toBeNull()
    })

    it('leaves at "later", from the page and from the practice', async () => {
      const user = userEvent.setup()
      await renderPage()
      await screen.findByText('هذه نقاطك التسع')
      await user.click(
        screen.getAllByRole('button', { name: 'إعادة التوازن' })[0]!,
      )
      await press(user, 'practise later')
      expect(waits()).toBeNull()
      expect(screen.getByRole('heading', { name: 'بقي 8 س' })).toBeVisible()
    })

    it('keeps the rebalance for when a week ahead begins', async () => {
      const user = userEvent.setup()
      // The evening before the week.
      at('2026-12-13T21:00:00')
      await renderPage({ ...arrangedWeek(), isCurrent: false })
      await screen.findByText('هذه نقاطك التسع')
      await user.click(await tab(/^العمل/))
      await press(user, 'التالي')
      expect(await screen.findByText(/ويمتلئ باللون/)).toBeVisible()
      await press(user, 'التالي')
      expect(await screen.findByText('أسبوعك يبدأ غدًا')).toBeVisible()
      await press(user, 'حسنًا')
      expect(waits()).toBe('balance')
    })

    it('says nothing on the last day, when the wrap-up is asked for', async () => {
      at('2026-12-20T10:00:00')
      await renderPage()
      await screen.findByRole('link', { name: 'مراجعة الأسبوع' })
      expect(screen.queryByText('هذه نقاطك التسع')).toBeNull()
      expect(waits()).toBe('all')
    })
  })
})
