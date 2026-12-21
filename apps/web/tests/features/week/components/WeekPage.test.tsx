import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { WeekDto } from '@tis3a/contracts'
import type { HttpHandler } from 'msw'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WeekPage } from '@/features/week'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import {
  GOAL_TASK_ID,
  habitFixture,
  weekAreaFixture,
  weekDtoFixture,
} from '../../../mocks/fixtures/weeks'
import { dayFixture, sessionDtoFixture } from '../../../mocks/fixtures/sessions'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const WEEK = '2026-12-14'

function mockApi(week: WeekDto | (() => Response) = weekDtoFixture()) {
  server.use(
    // Monday week start: `WEEK` is a week start.
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url(`/weeks/get/${WEEK}`), () =>
      typeof week === 'function' ? week() : HttpResponse.json({ data: week }),
    ),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.get(url('/habits/list'), () =>
      HttpResponse.json({ data: [habitFixture()] }),
    ),
    http.get(url('/days/range'), () =>
      HttpResponse.json({ data: [dayFixture({ date: '2026-12-14' })] }),
    ),
    http.get(url('/blocks/settings'), () =>
      HttpResponse.json({
        data: [
          { block: 'after_fajr', type: 'focus' },
          { block: 'before_dhuhr', type: 'focus' },
          { block: 'after_dhuhr', type: 'focus' },
          { block: 'after_isha', type: 'rest' },
        ],
      }),
    ),
  )
}

const slots = () => ({
  rebalance: vi.fn((input: { areas: unknown[] }) => (
    <p>rebalance sheet {input.areas.length}</p>
  )),
  editArea: vi.fn((areaId: string) => <p>area editor {areaId}</p>),
  editTask: vi.fn((task: { title: string }) => <p>task editor {task.title}</p>),
  addTask: vi.fn((areaId: string) => <p>add task {areaId}</p>),
  logWork: vi.fn((date: string) => <p>log work {date}</p>),
  session: vi.fn((session: { id: string }) => <p>session {session.id}</p>),
})

async function renderPage(
  week: Parameters<typeof mockApi>[0] = weekDtoFixture(),
  ...overrides: HttpHandler[]
) {
  mockApi(week)
  server.use(...overrides)
  const props = slots()
  await renderWithRouter(<WeekPage week={WEEK} {...props} />)
  return props
}

describe('WeekPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the header, the hours against the target and the days so far', async () => {
    await renderPage()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'الأسبوع' }),
    ).toBeVisible()
    expect(screen.getByText('الأسبوع 51 · 14 ديسمبر – 20 ديسمبر')).toBeVisible()
    expect(screen.getByText('11 س من 19 س هدف التركيز')).toBeVisible()
    expect(screen.getByText('58٪ من هدف الساعات')).toBeVisible()
    expect(
      screen.getByText(
        'جلستان · أيام نشطة: 2 من 3 أيام حتى الآن · 4 أيام قادمة',
      ),
    ).toBeVisible()
    // This week: no way back to it, and the wrap-up waits for the last day.
    expect(screen.queryByRole('link', { name: 'هذا الأسبوع' })).toBeNull()
    expect(screen.getByText('مراجعة الأسبوع يوم الأحد')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'مراجعة الأسبوع' }),
    ).toHaveAttribute('href', '/wrapup')
  })

  it('sends no write request while browsing weeks', async () => {
    const writes: string[] = []
    const onRequest = ({ request }: { request: Request }) => {
      if (request.method !== 'GET') {
        writes.push(`${request.method} ${request.url}`)
      }
    }
    server.events.on('request:start', onRequest)
    await renderPage()
    const user = userEvent.setup()
    await user.click(
      await screen.findByRole('link', { name: 'الأسبوع السابق' }),
    )
    await user.click(screen.getByRole('link', { name: 'الأسبوع التالي' }))
    server.events.removeListener('request:start', onRequest)
    expect(writes).toEqual([])
  })

  it('shows badges and the done circle from each task’s derived state', async () => {
    const [work] = weekDtoFixture().areas
    await renderPage(
      weekDtoFixture({
        areas: [
          work!,
          weekAreaFixture({
            areaId: STUDY_ID,
            points: 0,
            plannedMinutes: 0,
            tasks: [
              taskFixture({
                id: 'p',
                title: 'مهمة مؤجلة',
                areaId: STUDY_ID,
                state: 'parked',
              }),
            ],
          }),
        ],
      }),
    )
    const goal = (
      await screen.findByRole('button', { name: /إطلاق الصفحة/ })
    ).closest('li')!
    expect(within(goal).getByText('الهدف')).toBeVisible()
    expect(
      within(goal).getByRole('checkbox', { name: 'إنجاز «إطلاق الصفحة»' }),
    ).not.toBeChecked()
    const working = screen
      .getByRole('button', { name: /تصميم الشعار/ })
      .closest('li')!
    expect(within(working).getByText('قيد العمل')).toBeVisible()
    const done = screen.getByRole('checkbox', { name: 'إنجاز «كتابة النص»' })
    expect(done).toBeChecked()
    expect(within(done.closest('li')!).queryByText('قيد العمل')).toBeNull()
    const parked = screen
      .getByRole('button', { name: /مهمة مؤجلة/ })
      .closest('li')!
    expect(within(parked).getByText('مؤجلة')).toBeVisible()
  })

  it('folds tasks that are not this week and areas without an open goal task', async () => {
    const user = userEvent.setup()
    await renderPage()
    const study = await screen.findByRole('button', {
      name: /الدراسة/,
      expanded: false,
    })
    expect(screen.queryByText('قراءة الفصل الثالث')).toBeNull()
    await user.click(study)
    await user.click(
      screen.getByRole('button', { name: 'ليست هذا الأسبوع (1)' }),
    )
    expect(screen.getByText('قراءة الفصل الثالث')).toBeVisible()
  })

  it('marks a task done at once and saves it', async () => {
    const user = userEvent.setup()
    let body: unknown
    await renderPage()
    const doneWeek = weekDtoFixture()
    const goal = doneWeek.areas[0]!.tasks[0]!
    doneWeek.areas[0]!.tasks[0] = {
      ...goal,
      doneAt: '2026-12-16T10:00:00.000Z',
      state: 'done',
    }
    server.use(
      http.put(url(`/tasks/update/${GOAL_TASK_ID}`), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: taskFixture({ id: GOAL_TASK_ID }) })
      }),
      // Once saved, the refetch answers with the task done.
      http.get(url(`/weeks/get/${WEEK}`), () =>
        HttpResponse.json({ data: body ? doneWeek : weekDtoFixture() }),
      ),
    )
    const circle = await screen.findByRole('checkbox', {
      name: 'إنجاز «إطلاق الصفحة»',
    })
    await user.click(circle)
    await vi.waitFor(() => expect(circle).toBeChecked())
    await vi.waitFor(() => expect(body).toEqual({ done: true }))
    expect(circle).toBeChecked()
  })

  it('tells late from done without colour: its own name and corner mark', async () => {
    await renderPage()
    const habits = await screen.findByRole('list', { name: 'قراءة القرآن' })
    const [done, late] = within(habits).getAllByRole('listitem')
    expect(done).toHaveTextContent('أُنجزت')
    expect(late).toHaveTextContent('أُنجزت متأخرة')
    expect(late).toHaveAttribute('data-state', 'late')
    // The corner mark is a second shape, drawn only on a late day.
    expect(late!.querySelector('.bg-warning')).not.toBeNull()
    expect(done!.querySelector('.bg-warning')).toBeNull()
    expect(screen.getByText(/✓ بنقطة: متأخرة/)).toBeVisible()
  })

  it('shows the habits error with a retry, and the empty line', async () => {
    const user = userEvent.setup()
    let fail = true
    await renderPage(
      weekDtoFixture(),
      http.get(url('/habits/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: [] }),
      ),
    )
    const card = (
      await screen.findByRole('heading', { name: 'العادات' })
    ).closest('section')!
    expect(await within(card).findByRole('alert')).toHaveTextContent(
      'ليست لديك صلاحية لهذا الإجراء.',
    )
    fail = false
    await user.click(
      within(card).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await within(card).findByText('لا عادات بعد.')).toBeVisible()
  })

  it('shows a habits skeleton while they load', async () => {
    await renderPage(
      weekDtoFixture(),
      http.get(url('/habits/list'), () => new Promise<Response>(() => {})),
    )
    const card = (
      await screen.findByRole('heading', { name: 'العادات' })
    ).closest('section')!
    expect(within(card).getByRole('status')).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })

  it('says so when no session fell in a focus block', async () => {
    await renderPage(weekDtoFixture({ days: [] }))
    const card = (
      await screen.findByRole('heading', { name: 'متى تركّز' })
    ).closest('section')!
    expect(
      within(card).getByText('لا جلسات في فترات التركيز هذا الأسبوع.'),
    ).toBeVisible()
  })

  it('moves the goal counter with a goal task marked done', async () => {
    const user = userEvent.setup()
    await renderPage(
      weekDtoFixture(),
      http.put(
        url(`/tasks/update/${GOAL_TASK_ID}`),
        () => new Promise<Response>(() => {}),
      ),
    )
    expect(await screen.findByText('الهدف · 0 من مهمة واحدة')).toBeVisible()
    await user.click(
      screen.getByRole('checkbox', { name: 'إنجاز «إطلاق الصفحة»' }),
    )
    expect(await screen.findByText('الهدف · 1 من مهمة واحدة')).toBeVisible()
  })

  it('lists focus blocks by time and names the unused ones', async () => {
    await renderPage()
    const card = (
      await screen.findByRole('heading', { name: 'متى تركّز' })
    ).closest('section')!
    expect(within(card).getByText('بعد الفجر')).toBeVisible()
    expect(within(card).getByText('1 س 30 د')).toBeVisible()
    expect(await within(card).findByText('لم تُستخدم: قبل الظهر')).toBeVisible()
  })

  it('opens the rebalance sheet with the plan’s areas, and the area and task editors', async () => {
    const user = userEvent.setup()
    const props = await renderPage()
    await user.click(
      (await screen.findAllByRole('button', { name: 'إعادة التوازن' }))[0]!,
    )
    expect(screen.getByText('rebalance sheet 2')).toBeVisible()
    expect(props.rebalance.mock.calls[0]?.[0]).toMatchObject({
      weekStart: WEEK,
      lastDay: '2026-12-20',
      sessionsCount: 2,
      minutesLeft: 480,
    })
    await user.click(screen.getByRole('button', { name: 'تعديل العمل' }))
    expect(screen.getByText(`area editor ${WORK_ID}`)).toBeVisible()
    await user.click(
      screen.getByRole('button', { name: 'إضافة مهمة إلى العمل' }),
    )
    expect(screen.getByText(`add task ${WORK_ID}`)).toBeVisible()
  })

  it('lists this week’s rebalances on one line', async () => {
    await renderPage(
      weekDtoFixture({
        plan: planFixture({
          rebalances: [
            {
              effectiveDate: '2026-12-16',
              appliedAt: '2026-12-16T13:05:00.000Z',
              before: { [WORK_ID]: 6 },
              after: { [WORK_ID]: 4 },
            },
          ],
        }),
      }),
    )
    const line = (await screen.findByText('تغييرات هذا الأسبوع')).parentElement!
    expect(line).toHaveTextContent('الأربعاء')
    expect(line).toHaveTextContent('العمل 6←4')
  })

  it('offers no rebalance for a past week and shows no habit days', async () => {
    await renderPage(
      weekDtoFixture({ isCurrent: false, isPast: true, elapsedDays: 7 }),
    )
    expect(
      await screen.findByRole('link', { name: 'هذا الأسبوع' }),
    ).toBeVisible()
    expect(screen.queryByRole('button', { name: 'إعادة التوازن' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'العادات' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'مراجعة الأسبوع' })).toBeNull()
  })

  it('makes wrapping up the primary action on the last day', async () => {
    await renderPage(weekDtoFixture({ elapsedDays: 7 }))
    expect(
      await screen.findByText('ينتهي أسبوعك اليوم. راجعه وخطّط للقادم.'),
    ).toBeVisible()
  })

  it('points an unplanned next week to the wrap-up', async () => {
    await renderPage(
      weekDtoFixture({
        isCurrent: false,
        plan: null,
        elapsedDays: 0,
        areas: [],
        days: [],
      }),
    )
    expect(await screen.findByText('لا خطة لهذا الأسبوع')).toBeVisible()
    expect(
      screen.getByText('لم يُخطَّط بعد · تُخطَّط الأسابيع في المراجعة'),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'فتح المراجعة' })).toHaveAttribute(
      'href',
      '/wrapup',
    )
    expect(
      screen.getByRole('button', { name: 'الأسبوع التالي' }),
    ).toBeDisabled()
  })

  it('shows a skeleton while loading', async () => {
    mockApi(() => new Promise<Response>(() => {}) as unknown as Response)
    await renderWithRouter(<WeekPage week={WEEK} {...slots()} />)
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
    expect(await screen.findByText('11 س من 19 س هدف التركيز')).toBeVisible()
  })
  describe('time log', () => {
    // Monday 14th holds a 00:30 session, a 20-minute and a 90-minute one; today is Wednesday 16th.
    const logWeek = () => {
      const week = weekDtoFixture()
      return weekDtoFixture({
        days: week.days.map((day, index) =>
          index === 0
            ? {
                ...day,
                prayers: [
                  {
                    name: 'fajr',
                    time: '06:10',
                    at: '2026-12-14T05:10:00.000Z',
                  },
                ],
                sessions: [
                  sessionDtoFixture({
                    id: 'night',
                    date: day.date,
                    startMinute: 30,
                    minutes: 30,
                  }),
                  sessionDtoFixture({
                    id: 'short',
                    date: day.date,
                    startMinute: 9 * 60,
                    minutes: 20,
                  }),
                  sessionDtoFixture({
                    id: 'long',
                    date: day.date,
                    startMinute: 13 * 60,
                    minutes: 90,
                    taskTitle: 'تصميم الشعار',
                  }),
                ],
              }
            : day,
        ),
      })
    }

    it('puts a 00:30 session in the night band, and only there', async () => {
      await renderPage(logWeek())
      const night = await screen.findByRole('button', {
        name: /^العمل · .*00:30–01:00/,
      })
      expect(night.closest('[data-night]')).not.toBeNull()
      expect(screen.getAllByText('الليل')).toHaveLength(1)
    })

    it('gives each night session its own row, in time order', async () => {
      const week = weekDtoFixture()
      await renderPage(
        weekDtoFixture({
          days: week.days.map((day, index) =>
            index === 5
              ? {
                  ...day,
                  sessions: [149, 178, 192].map((startMinute) =>
                    sessionDtoFixture({
                      id: `n${startMinute}`,
                      date: day.date,
                      startMinute,
                      minutes: 6,
                    }),
                  ),
                }
              : day,
          ),
        }),
      )
      const night = await screen.findByRole('button', { name: /02:29–02:35/ })
      const tops = [/02:29/, /02:58/, /03:12/].map(
        (name) => screen.getByRole('button', { name }).style.top,
      )
      expect(tops).toEqual(['2px', '26px', '50px'])
      // 20 px rows: tall enough for the area name.
      expect(night).toHaveTextContent('العمل')
    })

    it('says when the focus bands fail and retries them', async () => {
      const user = userEvent.setup()
      let fail = true
      await renderPage(
        logWeek(),
        http.get(url('/days/range'), () =>
          fail
            ? HttpResponse.json(errorFixture('users', 'settingsIncomplete'), {
                status: 422,
              })
            : HttpResponse.json({
                data: [dayFixture({ date: '2026-12-14' })],
              }),
        ),
      )
      const section = (await screen.findByText('سجلّ الوقت')).closest('section')!
      const alert = await within(section).findByRole('alert')
      // The rest of the log still renders.
      expect(
        within(section).getByRole('button', { name: /13:00–14:30/ }),
      ).toBeVisible()
      fail = false
      await user.click(
        within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
      )
      await waitFor(() =>
        expect(within(section).queryByRole('alert')).toBeNull(),
      )
      expect(
        section.querySelectorAll('[data-focus-band]').length,
      ).toBeGreaterThan(0)
    })

    it('reads its label on every area colour: ink on ochre and khaki in light mode', async () => {
      const week = logWeek()
      await renderPage(
        week,
        http.get(url('/areas/list'), () =>
          HttpResponse.json({
            data: areasFixture().map((area) =>
              area.id === WORK_ID ? { ...area, swatch: 'ochre' } : area,
            ),
          }),
        ),
      )
      const long = await screen.findByRole('button', { name: /13:00–14:30/ })
      expect(long).toHaveClass(
        'bg-swatch-ochre',
        'text-foreground',
        'dark:text-card',
      )
    })

    it('draws no night band when no session needs it', async () => {
      await renderPage()
      await screen.findByText('سجلّ الوقت')
      expect(screen.queryByText('الليل')).toBeNull()
      expect(document.querySelector('[data-night]')).toBeNull()
    })

    it('labels a 90-minute session with its area and task, a 20-minute one not at all', async () => {
      await renderPage(logWeek())
      const long = await screen.findByRole('button', {
        name: /تصميم الشعار · .*13:00–14:30/,
      })
      expect(long).toHaveTextContent('العملتصميم الشعار')
      const short = screen.getByRole('button', { name: /09:00–09:20/ })
      expect(short).toHaveTextContent('')
    })

    it('opens the session dialog from the keyboard', async () => {
      const user = userEvent.setup()
      const props = await renderPage(logWeek())
      const long = await screen.findByRole('button', { name: /13:00–14:30/ })
      long.focus()
      await user.keyboard('{Enter}')
      expect(await screen.findByText('session long')).toBeVisible()
      expect(props.session.mock.calls[0]?.[0]).toMatchObject({
        id: 'long',
        start: 780,
        end: 870,
        areaName: 'العمل',
        swatch: 'violet',
      })
    })

    it('draws prayers, focus bands and the legend', async () => {
      await renderPage(logWeek())
      await screen.findByText('سجلّ الوقت')
      expect(screen.getByText('جلسة مسجّلة')).toBeVisible()
      expect(screen.getByText('فترة تركيز')).toBeVisible()
      expect(screen.getByText('صلاة')).toBeVisible()
      const monday = document.querySelector('[data-day="2026-12-14"]')!
      expect(monday.querySelector('[data-prayer="fajr"]')).not.toBeNull()
      expect(
        await within(monday as HTMLElement).findAllByText(
          (_, element) => element?.hasAttribute('data-focus-band') ?? false,
        ),
      ).toHaveLength(2)
    })

    it('says what an empty day is: nothing logged before today, ahead after', async () => {
      await renderPage(logWeek())
      const tuesday = await screen.findByRole('button', {
        name: 'تسجيل جلسة يوم الثلاثاء 15 ديسمبر',
      })
      const column = tuesday.closest('[data-day]') as HTMLElement
      expect(within(column).getByText('لا شيء مسجّل')).toBeVisible()
      const thursday = document.querySelector(
        '[data-day="2026-12-17"]',
      ) as HTMLElement
      expect(within(thursday).getByText('قادم')).toBeVisible()
      expect(within(thursday).getByRole('button')).toBeDisabled()
    })

    it('logs work on an elapsed day from its header, and on today from the card', async () => {
      const user = userEvent.setup()
      const props = await renderPage(logWeek())
      await user.click(
        await screen.findByRole('button', {
          name: 'تسجيل جلسة يوم الثلاثاء 15 ديسمبر',
        }),
      )
      expect(await screen.findByText('log work 2026-12-15')).toBeVisible()
      expect(props.logWork).toHaveBeenLastCalledWith(
        '2026-12-15',
        expect.any(Function),
      )
      await user.click(screen.getByRole('button', { name: 'تسجيل جلسة' }))
      expect(props.logWork).toHaveBeenLastCalledWith(
        '2026-12-16',
        expect.any(Function),
      )
    })

    it('offers no logging on a past week', async () => {
      await renderPage(
        weekDtoFixture({ isCurrent: false, isPast: true, elapsedDays: 7 }),
      )
      await screen.findByText('سجلّ الوقت')
      expect(screen.queryByRole('button', { name: 'تسجيل جلسة' })).toBeNull()
      expect(
        screen.queryByRole('button', { name: /^تسجيل جلسة يوم/ }),
      ).toBeNull()
    })

    it('opens the phone day tabs on today and switches the day shown', async () => {
      const user = userEvent.setup()
      await renderPage(logWeek())
      const tabs = await screen.findByRole('radiogroup', {
        name: 'أيام الأسبوع',
      })
      expect(
        within(tabs).getByRole('radio', { name: 'الأربعاء · اليوم' }),
      ).toHaveAttribute('aria-checked', 'true')
      const monday = document.querySelector('[data-day="2026-12-14"]')!
      expect(monday).toHaveClass('max-sm:hidden')
      await user.click(within(tabs).getByRole('radio', { name: /الاثنين/ }))
      expect(monday).not.toHaveClass('max-sm:hidden')
    })

    it('lists each day’s sessions for screen readers', async () => {
      await renderPage(logWeek())
      const heading = await screen.findByRole('heading', {
        name: 'الجلسات حسب اليوم',
      })
      const list = heading.nextElementSibling as HTMLElement
      expect(within(list).getAllByRole('listitem')).toHaveLength(10)
      expect(list).toHaveTextContent('الثلاثاء 15 ديسمبر · لا شيء مسجّل')
      expect(list).toHaveTextContent('الخميس 17 ديسمبر · قادم')
    })
  })
})
