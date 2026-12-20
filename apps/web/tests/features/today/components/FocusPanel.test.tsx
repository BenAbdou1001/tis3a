import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { TimerStartRequest, TodayDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinishQuestion } from '@/features/sessions'
import { TodayPage } from '@/features/today'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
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

/** The after-Dhuhr block, arranged on Work with its goal task. */
const arrange: TodayDto['recommendation'] = {
  mode: 'arrange',
  areaId: WORK_ID,
  task: goalTask,
  reason: { areaId: WORK_ID, points: 4 },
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

const editTask = vi.fn((task: { title: string }) => (
  <p>task editor {task.title}</p>
))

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
        blockType={() => null}
        editTask={editTask}
        finishQuestion={<FinishQuestion />}
        habits={() => null}
        habitCheck={() => null}
        habitDone={() => null}
        evening={() => null}
      />
      <AppToaster />
    </>,
  )
  return screen.findByRole('region', { name: 'التركيز الآن' })
}

const tag = (panel: HTMLElement) => panel.dataset.state

describe('FocusPanel', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  it('ready: recommends the planned area and task with its reason and actions', async () => {
    const panel = await renderAt('14:20', { recommendation: arrange })
    expect(tag(panel)).toBe('ready')
    expect(within(panel).getByText('بعد الظهر · حتى 15:50')).toBeVisible()
    expect(within(panel).getByText('جاهز')).toBeVisible()
    expect(within(panel).getByText('مهمة الهدف')).toBeVisible()
    expect(
      within(panel).getByRole('heading', { name: 'كتابة صفحة الهبوط' }),
    ).toBeVisible()
    expect(within(panel).getByText('النسخة العربية أولًا')).toBeVisible()
    expect(within(panel).getByText('العمل لها 4 من 9 نقاط')).toBeVisible()
    expect(within(panel).getByRole('button', { name: 'ابدأ' })).toBeEnabled()
    expect(
      within(panel).getByRole('radiogroup', { name: 'المدة' }),
    ).toBeVisible()
    expect(within(panel).getByRole('button', { name: 'تغيير' })).toBeVisible()
    await userEvent.click(
      within(panel).getByRole('button', { name: 'تعديل المهمة' }),
    )
    expect(screen.getByText('task editor كتابة صفحة الهبوط')).toBeVisible()
  })

  it('starts with the chosen duration and shows the running timer', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { recommendation: arrange })
    const started = () =>
      timerFixture({
        taskId: 'goal-task',
        startedAt: at('14:20').toISOString(),
        targetMinutes: 60,
      })
    let body: TimerStartRequest | undefined
    server.use(
      http.post(url('/sessions/timer/start'), async ({ request }) => {
        body = (await request.json()) as TimerStartRequest
        return HttpResponse.json({ data: started() })
      }),
      // The refetch after the start finds the timer on the server.
      http.get(url('/today'), () =>
        HttpResponse.json({
          data: todayFixture({ recommendation: arrange, timer: started() }),
        }),
      ),
    )
    await user.click(within(panel).getByRole('radio', { name: '1س' }))
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    expect(body).toEqual({
      areaId: WORK_ID,
      taskId: 'goal-task',
      targetMinutes: 60,
    })
    expect(await within(panel).findByText('يعمل')).toBeVisible()
    expect(within(panel).getByRole('timer')).toHaveTextContent('1:00:00')
  })

  it('running: a 1 h countdown shows the bar and its end', async () => {
    const panel = await renderAt('14:20', {
      timer: timerFixture({ targetMinutes: 60 }),
    })
    expect(tag(panel)).toBe('running')
    expect(within(panel).getByText('يعمل')).toBeVisible()
    expect(within(panel).getByRole('timer')).toHaveTextContent('40:00')
    expect(within(panel).getByText('ينتهي 15:00')).toBeVisible()
    expect(panel.querySelector('[style*="inline-size"]')).not.toBeNull()
    expect(
      within(panel).getByRole('button', { name: 'إيقاف مؤقت' }),
    ).toBeVisible()
    expect(within(panel).getByRole('button', { name: 'إيقاف' })).toBeVisible()
    expect(within(panel).queryByRole('button', { name: 'ابدأ' })).toBeNull()
  })

  it('running: past zero shows +MM:SS in the warning tone', async () => {
    const panel = await renderAt('14:20', {
      timer: timerFixture({
        startedAt: '2026-06-18T12:30:00.000Z',
        targetMinutes: 30,
      }),
    })
    const timer = within(panel).getByRole('timer')
    expect(timer).toHaveTextContent('+20:00')
    expect(timer).toHaveClass('text-warning')
    expect(within(panel).getByText('تجاوزت الوقت الذي اخترته')).toBeVisible()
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
    expect(await within(panel).findByText('متوقف')).toBeVisible()
    expect(tag(panel)).toBe('paused')
    expect(within(panel).getByRole('button', { name: 'استئناف' })).toBeVisible()
    expect(within(panel).getByRole('button', { name: 'إيقاف' })).toBeVisible()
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
    expect(
      (await screen.findAllByText('لا يوجد مؤقّت يعمل الآن.'))[0],
    ).toBeVisible()
  })

  it('saved: stop shows the saved line, Next returns to ready', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', {
      timer: timerFixture(),
      recommendation: arrange,
    })
    server.use(
      http.post(url('/sessions/timer/stop'), () =>
        HttpResponse.json({
          data: {
            discarded: false,
            session: sessionDtoFixture({ minutes: 32, source: 'timer' }),
            askFinishTask: false,
          },
        }),
      ),
      // The refetch after the stop: no timer any more.
      http.get(url('/today'), () =>
        HttpResponse.json({
          data: todayFixture({ recommendation: arrange }),
        }),
      ),
    )
    await user.click(within(panel).getByRole('button', { name: 'إيقاف' }))
    expect(await within(panel).findByText('حُفظ · 32 د · العمل')).toBeVisible()
    expect(tag(panel)).toBe('saved')
    // The ready body stays under the saved line (prototype): Start works without Next.
    expect(within(panel).getByRole('button', { name: 'ابدأ' })).toBeEnabled()
    await user.click(within(panel).getByRole('button', { name: 'التالي' }))
    expect(tag(panel)).toBe('ready')
  })

  it('saved on a task: asks the finish question inline; yes closes the saved line', async () => {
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
    await user.click(within(panel).getByRole('button', { name: 'إيقاف' }))
    expect(
      await within(panel).findByText('هل أنهيت «كتابة صفحة الهبوط»؟'),
    ).toBeVisible()
    expect(within(panel).queryByRole('button', { name: 'التالي' })).toBeNull()
    await user.click(
      within(panel).getByRole('button', { name: 'نعم، أنجزتها' }),
    )
    await vi.waitFor(() => expect(tag(panel)).toBe('ready'))
    expect(done).toEqual({ done: true })
  })

  it('asks the finish question inline after a stop from the top bar', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { recommendation: arrange })
    act(() =>
      useFinishPromptStore.setState({
        pending: { taskId: 'goal-task', taskTitle: 'كتابة صفحة الهبوط' },
      }),
    )
    expect(
      await within(panel).findByText('هل أنهيت «كتابة صفحة الهبوط»؟'),
    ).toBeVisible()
    const notYet = within(panel).getByRole('button', { name: 'ليس بعد' })
    expect(notYet).toHaveFocus()
    await user.click(notYet)
    expect(tag(panel)).toBe('ready')
  })

  it('starting a new session answers an open finish question "not yet"', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { recommendation: arrange })
    useFinishPromptStore.setState({
      pending: { taskId: 'goal-task', taskTitle: 'كتابة صفحة الهبوط' },
    })
    server.use(
      http.post(url('/sessions/timer/start'), () =>
        HttpResponse.json({ data: timerFixture() }),
      ),
    )
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    await vi.waitFor(() =>
      expect(useFinishPromptStore.getState().pending).toBeNull(),
    )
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
    await user.click(within(panel).getByRole('button', { name: 'إيقاف' }))
    expect(
      (await screen.findAllByText('أقل من 5 دقائق — لم تُحفظ'))[0],
    ).toBeVisible()
    expect(tag(panel)).not.toBe('saved')
    expect(within(panel).queryByRole('timer')).toBeNull()
    await user.click(
      (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!,
    )
    expect(await within(panel).findByRole('timer')).toBeVisible()
    expect(token).toBe('tok')
  })

  it('never claims no task while the tasks list failed, and retries', async () => {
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
    expect(within(panel).queryByText(/لا مهمة مخطّطة/)).toBeNull()
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(
      await within(panel).findByRole('heading', { name: 'كتابة صفحة الهبوط' }),
    ).toBeVisible()
  })

  it('pick: own mode offers the areas by hours left; Start needs a pick', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', {
      recommendation: {
        mode: 'own',
        areas: [
          { areaId: STUDY_ID, points: 5, minutesLeft: 180 },
          { areaId: WORK_ID, points: 4, minutesLeft: 90 },
        ],
      },
    })
    expect(tag(panel)).toBe('pick')
    expect(within(panel).getByText('اختيارك')).toBeVisible()
    expect(
      within(panel).getByRole('heading', { name: 'على ماذا تعمل؟' }),
    ).toBeVisible()
    const chips = within(
      within(panel).getByRole('group', { name: 'على ماذا تعمل؟' }),
    ).getAllByRole('button')
    expect(chips.map((chip) => chip.textContent)).toEqual([
      'الدراسة · 3 س متبقية',
      'العمل · 1 س 30 د متبقية',
    ])
    expect(within(panel).getByRole('button', { name: 'ابدأ' })).toBeDisabled()
    await user.click(chips[0]!)
    expect(tag(panel)).toBe('ready')
    expect(within(panel).getByRole('button', { name: 'ابدأ' })).toBeEnabled()
  })

  it('rest: a rest block offers nothing to start', async () => {
    const panel = await renderAt('19:30')
    expect(tag(panel)).toBe('rest')
    expect(within(panel).getByText('راحة')).toBeVisible()
    expect(
      within(panel).getByRole('heading', { name: 'وقت راحة' }),
    ).toBeVisible()
    expect(within(panel).getByRole('button', { name: 'ابدأ' })).toBeDisabled()
  })

  it('prayer: the gap offers to start something now', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('20:20')
    expect(tag(panel)).toBe('prayer')
    expect(within(panel).getByText('وقت الصلاة')).toBeVisible()
    await user.click(
      within(panel).getByRole('button', { name: 'ابدأ شيئًا الآن' }),
    )
    expect(
      screen.getByRole('dialog', { name: 'اعمل على شيء آخر' }),
    ).toBeVisible()
  })

  it('no plan: asks to plan the week', async () => {
    const panel = await renderAt('14:20', { plan: null })
    expect(tag(panel)).toBe('no-plan')
    expect(
      within(panel).getByRole('link', { name: 'خطّط أسبوعك' }),
    ).toBeVisible()
  })

  it('warns when 2 h chosen at 15:00 ends after Asr', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('15:00', { recommendation: arrange })
    expect(within(panel).queryByText(/بعد العصر/)).toBeNull()
    await user.click(within(panel).getByRole('radio', { name: '2س' }))
    expect(
      within(panel).getByText('ينتهي 17:00 — بعد العصر 16:50'),
    ).toBeVisible()
  })

  it('announces the next prayer within 15 minutes', async () => {
    const panel = await renderAt('16:40')
    expect(within(panel).getByText('العصر بعد 10 د')).toBeVisible()
  })

  it('changes the area and task for this session only', async () => {
    const user = userEvent.setup()
    const panel = await renderAt('14:20', { recommendation: arrange })
    let body: TimerStartRequest | undefined
    server.use(
      http.post(url('/sessions/timer/start'), async ({ request }) => {
        body = (await request.json()) as TimerStartRequest
        return HttpResponse.json({ data: timerFixture({ oneOff: true }) })
      }),
    )
    await user.click(within(panel).getByRole('button', { name: 'تغيير' }))
    const dialog = screen.getByRole('dialog', { name: 'اعمل على شيء آخر' })
    await user.click(within(dialog).getByRole('radio', { name: 'الدراسة' }))
    await user.click(
      within(dialog).getByRole('radio', { name: 'حل تمارين الفصل الثالث' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'تم' }))
    expect(within(panel).getByText('لهذه الجلسة فقط')).toBeVisible()
    expect(
      within(panel).getByRole('heading', { name: 'حل تمارين الفصل الثالث' }),
    ).toBeVisible()
    expect(within(panel).queryByText(/من 9 نقاط/)).toBeNull()
    await user.click(within(panel).getByRole('button', { name: 'ابدأ' }))
    expect(body).toEqual({
      areaId: STUDY_ID,
      taskId: 'study-task',
      oneOff: true,
    })
  })
})
