import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  TimerDto,
  TimerStartRequest,
  TimerTaskRequest,
  TodayDto,
} from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinishQuestion } from '@/features/sessions'
import { TodayPage } from '@/features/today'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { STUDY_ID, WORK_ID, areasFixture } from '../../../mocks/fixtures/areas'
import { sessionDtoFixture } from '../../../mocks/fixtures/sessions'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { timerFixture, todayFixture } from '../../../mocks/fixtures/today'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

const goalTask = taskFixture({ id: 'goal-task', isGoal: true })
const studyTask = taskFixture({
  id: 'study-task',
  title: 'حل تمارين الفصل الثالث',
  notes: null,
  areaId: STUDY_ID,
})

/** The plan puts Study in the after-Dhuhr block. */
const arrange: TodayDto['recommendation'] = {
  mode: 'arrange',
  areaId: STUDY_ID,
  task: null,
  reason: { areaId: STUDY_ID, points: 4 },
}

/** 18 June 2026 at `time` in Algiers (UTC+1). */
const at = (time: string) => new Date(`2026-06-18T${time}:00+01:00`)

function mockApi(
  overrides: Partial<TodayDto>,
  tasks: () => Response = () =>
    HttpResponse.json({ data: [goalTask, studyTask] }),
) {
  server.use(
    // Built per request, so `serverNow` (Today's and the timer's) follows the faked clock.
    http.get(url('/today'), () =>
      HttpResponse.json({
        data: todayFixture({
          ...overrides,
          timer: overrides.timer
            ? { ...overrides.timer, serverNow: new Date().toISOString() }
            : null,
        }),
      }),
    ),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.get(url('/tasks/list'), tasks),
  )
}

async function renderAt(
  time: string,
  overrides: Partial<TodayDto> = {},
  tasks?: () => Response,
) {
  vi.useFakeTimers({ toFake: ['Date'], now: at(time) })
  mockApi(overrides, tasks)
  await renderWithRouter(
    <>
      <TodayPage
        logWork={() => null}
        session={() => null}
        notes={() => null}
        finishQuestion={<FinishQuestion />}
        habits={() => null}
        evening={() => null}
        morning={() => null}
        weekShare={() => null}
      />
      <AppToaster />
    </>,
  )
  return screen.findByRole('region', { name: 'المؤقّت' })
}

const tag = (panel: HTMLElement) => panel.dataset.state

describe('TimerCard', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  const areaPanels = (panel: HTMLElement) =>
    within(within(panel).getByRole('list', { name: 'مجالاتك' }))
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent)

  /** Records what each write sent; Today answers with the timer it leaves. */
  function mockTimer(first: TimerDto | null = null) {
    let timer = first
    const calls: unknown[] = []
    server.use(
      http.post(url('/sessions/timer/start'), async ({ request }) => {
        const body = (await request.json()) as TimerStartRequest
        calls.push({ start: body })
        timer = timerFixture({
          areaId: body.areaId,
          taskId: body.taskId ?? null,
          targetMinutes: body.targetMinutes ?? null,
          startedAt: new Date().toISOString(),
        })
        return HttpResponse.json({ data: timer })
      }),
      http.post(url('/sessions/timer/stop'), () => {
        calls.push('stop')
        timer = null
        return HttpResponse.json({
          data: {
            discarded: false,
            session: sessionDtoFixture({ minutes: 32, source: 'timer' }),
            askFinishTask: false,
          },
        })
      }),
      http.put(url('/sessions/timer/task'), async ({ request }) => {
        const { taskId } = (await request.json()) as TimerTaskRequest
        calls.push({ task: taskId })
        timer = timer && {
          ...timer,
          taskId,
          serverNow: new Date().toISOString(),
        }
        return HttpResponse.json({ data: timer })
      }),
      http.get(url('/today'), () =>
        HttpResponse.json({
          data: todayFixture({
            timer: timer && { ...timer, serverNow: new Date().toISOString() },
          }),
        }),
      ),
    )
    return calls
  }

  it('idle: asks what to work on, with no area chosen', async () => {
    const panel = await renderAt('14:20')
    expect(tag(panel)).toBe('idle')
    expect(
      within(panel).getByRole('heading', { name: 'على ماذا ستعمل؟' }),
    ).toBeVisible()
    expect(within(panel).getByText('1:00:00')).toBeVisible()
    expect(within(panel).getByText('تنتهي 15:20')).toBeVisible()
    expect(areaPanels(panel)).toEqual([
      'ابدأ العمل، 1 س 30 د',
      'ابدأ الدراسة، 45 د',
      'كل المجالات',
    ])
  })

  it("offers the plan's area for now first", async () => {
    const panel = await renderAt('14:20', { recommendation: arrange })
    expect(areaPanels(panel)[0]).toBe('ابدأ الدراسة، 45 د')
  })

  it('Start asks for the area, then offers its tasks; without a task comes first', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20')
    const calls = mockTimer()
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    const picker = await screen.findByRole('dialog', {
      name: 'على ماذا ستعمل؟',
    })
    expect(calls).toEqual([])
    await user.click(
      within(picker).getByRole('button', { name: /العمل.*مهمة واحدة/ }),
    )
    expect(calls).toEqual([])
    const options = within(picker).getAllByRole('button')
    expect(options.map((option) => option.textContent)).toEqual([
      'كل المجالات',
      'ابدأ بلا مهمة',
      'كتابة صفحة الهبوط',
    ])
    await user.click(options[1]!)
    await within(panel).findByRole('timer')
    expect(calls).toEqual([{ start: { areaId: WORK_ID, targetMinutes: 60 } }])
    expect(
      within(panel).getByRole('button', { name: 'اختر مهمة (اختياري)' }),
    ).toBeVisible()
  })

  it('starts with a chosen task', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20')
    const calls = mockTimer()
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    const picker = await screen.findByRole('dialog')
    await user.click(within(picker).getByRole('button', { name: /الدراسة/ }))
    await user.click(
      within(picker).getByRole('button', { name: 'حل تمارين الفصل الثالث' }),
    )
    await within(panel).findByRole('timer')
    expect(calls).toEqual([
      {
        start: { areaId: STUDY_ID, taskId: 'study-task', targetMinutes: 60 },
      },
    ])
  })

  it('an area without tasks starts at once', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', {}, () =>
      HttpResponse.json({ data: [] }),
    )
    const calls = mockTimer()
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    const picker = await screen.findByRole('dialog')
    await user.click(within(picker).getByRole('button', { name: 'العمل' }))
    await within(panel).findByRole('timer')
    expect(calls).toHaveLength(1)
  })

  it('an area typed in the picker is created, then started', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20')
    const calls = mockTimer()
    let created: unknown
    server.use(
      http.post(url('/areas/create'), async ({ request }) => {
        created = await request.json()
        return HttpResponse.json({ data: { ...areasFixture()[0], id: 'new' } })
      }),
    )
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    const picker = await screen.findByRole('dialog')
    await user.type(within(picker).getByRole('textbox'), 'الرسم')
    await user.click(
      within(picker).getByRole('button', { name: 'مجال جديد: الرسم' }),
    )
    await vi.waitFor(() =>
      expect(calls).toEqual([{ start: { areaId: 'new', targetMinutes: 60 } }]),
    )
    expect(created).toEqual({ name: 'الرسم' })
  })

  it('running: changes and clears the task without restarting the time', async () => {
    const user = userEvent.setup()
    const timer = timerFixture({ targetMinutes: 60 })
    const panel = await renderAt('14:20', { timer })
    const calls = mockTimer(timer)
    await user.click(
      await within(panel).findByRole('button', { name: 'اختر مهمة (اختياري)' }),
    )
    let picker = await screen.findByRole('dialog', { name: 'مهمة هذه الجلسة' })
    expect(
      within(picker).getByRole('button', { name: /بلا مهمة/ }),
    ).toHaveAttribute('aria-current', 'true')
    await user.click(
      within(picker).getByRole('button', { name: 'كتابة صفحة الهبوط' }),
    )
    await user.click(
      await within(panel).findByRole('button', {
        name: 'تغيير المهمة: كتابة صفحة الهبوط',
      }),
    )
    picker = await screen.findByRole('dialog', { name: 'مهمة هذه الجلسة' })
    await user.click(within(picker).getByRole('button', { name: 'بلا مهمة' }))
    await within(panel).findByRole('button', { name: 'اختر مهمة (اختياري)' })
    expect(calls).toEqual([{ task: 'goal-task' }, { task: null }])
    expect(within(panel).getByRole('timer')).toHaveTextContent('40:00')
  })

  it('running: another area saves this session and starts the new one', async () => {
    const user = userEvent.setup()
    const timer = timerFixture()
    const panel = await renderAt('14:20', { timer })
    const calls = mockTimer(timer)
    expect(areaPanels(panel)).toEqual([
      'انتقل إلى الدراسة، 45 د',
      'كل المجالات',
    ])
    await user.click(
      within(panel).getByRole('button', { name: 'انتقل إلى الدراسة، 45 د' }),
    )
    expect(
      await within(panel).findByRole('heading', { name: 'الدراسة' }),
    ).toBeVisible()
    expect(calls).toEqual([
      'stop',
      { start: { areaId: STUDY_ID, targetMinutes: 60 } },
    ])
    expect(screen.getAllByText('حُفظ · 32 د · العمل')[0]).toBeVisible()
  })

  it('shows no timer when the switch stopped one session but could not start the next', async () => {
    const user = userEvent.setup()
    const timer = timerFixture()
    const panel = await renderAt('14:20', { timer })
    mockTimer(timer)
    server.use(
      http.post(url('/sessions/timer/start'), () =>
        HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 }),
      ),
    )
    await user.click(
      within(panel).getByRole('button', { name: 'انتقل إلى الدراسة، 45 د' }),
    )
    await vi.waitFor(() => expect(tag(panel)).toBe('idle'))
  })

  it('running: a 1 h countdown shows its end, and past zero says so', async () => {
    const panel = await renderAt('14:20', {
      timer: timerFixture({
        startedAt: '2026-06-18T12:30:00.000Z',
        targetMinutes: 30,
      }),
    })
    expect(within(panel).getByRole('timer')).toHaveTextContent('+20:00')
    expect(within(panel).getByText('انتهى الوقت')).toBeVisible()
  })

  it('retries the tasks list when it failed, rather than claim no task', async () => {
    const user = userEvent.setup()
    let fail = true
    const panel = await renderAt(
      '14:20',
      { timer: timerFixture({ taskId: 'goal-task' }) },
      () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 })
          : HttpResponse.json({ data: [goalTask, studyTask] }),
    )
    const alert = await within(panel).findByRole('alert')
    expect(within(panel).queryByText('اختر مهمة (اختياري)')).toBeNull()
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await within(panel).findByText('كتابة صفحة الهبوط')).toBeVisible()
  })

  it('pauses at once and resumes from the paused state', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { timer: timerFixture() })
    const paused = () => timerFixture({ pausedAt: at('14:20').toISOString() })
    server.use(
      http.post(url('/sessions/timer/pause'), () =>
        HttpResponse.json({ data: paused() }),
      ),
      http.get(url('/today'), () =>
        HttpResponse.json({ data: todayFixture({ timer: paused() }) }),
      ),
    )
    await user.click(within(panel).getByRole('button', { name: 'إيقاف مؤقت' }))
    expect(await within(panel).findByText('متوقف مؤقتًا')).toBeVisible()
    expect(tag(panel)).toBe('paused')
    expect(within(panel).getByRole('button', { name: 'استئناف' })).toBeVisible()
    expect(within(panel).getByRole('button', { name: 'إنهاء' })).toBeVisible()
  })

  it('rolls a failed pause back', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { timer: timerFixture() })
    server.use(
      http.post(url('/sessions/timer/pause'), () =>
        HttpResponse.json(errorFixture('sessions', 'noTimer'), {
          status: 404,
        }),
      ),
    )
    await user.click(within(panel).getByRole('button', { name: 'إيقاف مؤقت' }))
    expect((await screen.findAllByText('لا مؤقّت يعمل الآن.'))[0]).toBeVisible()
  })

  it('asks inline whether the task is finished after a stop', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', {
      timer: timerFixture({ taskId: 'goal-task' }),
      recommendation: arrange,
    })
    let done: unknown
    server.use(
      http.post(url('/sessions/timer/stop'), () =>
        HttpResponse.json({
          data: {
            discarded: false,
            session: sessionDtoFixture({
              minutes: 32,
              source: 'timer',
              taskId: 'goal-task',
              taskTitle: 'كتابة صفحة الهبوط',
            }),
            askFinishTask: true,
          },
        }),
      ),
      http.get(url('/today'), () =>
        HttpResponse.json({ data: todayFixture({ recommendation: arrange }) }),
      ),
      http.put(url('/tasks/update/:id'), async ({ request }) => {
        done = await request.json()
        return HttpResponse.json({ data: goalTask })
      }),
    )
    await user.click(within(panel).getByRole('button', { name: 'إنهاء' }))
    expect(
      await within(panel).findByText('هل أنهيت «كتابة صفحة الهبوط»؟'),
    ).toBeVisible()
    await user.click(
      within(panel).getByRole('button', { name: 'نعم، أنجزتها' }),
    )
    await vi.waitFor(() =>
      expect(within(panel).queryByText(/هل أنهيت/)).toBeNull(),
    )
    expect(done).toEqual({ done: true })
  })

  it('a stop under 5 minutes saves nothing; Undo brings the timer back', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { timer: timerFixture() })
    // The server's timer: gone after the stop, back after the restore.
    let running = false
    let token: unknown
    server.use(
      http.post(url('/sessions/timer/stop'), () =>
        HttpResponse.json({ data: { discarded: true, restoreToken: 'tok' } }),
      ),
      http.post(url('/sessions/timer/restore'), async ({ request }) => {
        token = ((await request.json()) as { restoreToken: string })
          .restoreToken
        running = true
        return HttpResponse.json({ data: timerFixture() })
      }),
      http.get(url('/today'), () =>
        HttpResponse.json({
          data: todayFixture({ timer: running ? timerFixture() : null }),
        }),
      ),
    )
    await user.click(within(panel).getByRole('button', { name: 'إنهاء' }))
    expect(
      (await screen.findAllByText('أقل من 5 دقائق، فلم تُحفظ'))[0],
    ).toBeVisible()
    await vi.waitFor(() => expect(tag(panel)).toBe('idle'))
    expect(within(panel).queryByRole('timer')).toBeNull()
    await user.click(
      (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!,
    )
    expect(await within(panel).findByRole('timer')).toBeVisible()
    expect(token).toBe('tok')
  })

  it('announces the next prayer within 15 minutes', async () => {
    const panel = await renderAt('16:40')
    expect(within(panel).getByText('العصر بعد 10 د')).toBeVisible()
  })

  it('warns when the chosen length ends after the next prayer', async () => {
    const panel = await renderAt('16:00')
    expect(
      within(panel).getByText('تنتهي 17:00، بعد العصر 16:50'),
    ).toBeVisible()
  })
})
