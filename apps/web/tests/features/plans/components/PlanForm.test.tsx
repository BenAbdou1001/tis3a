import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UserEvent } from '@testing-library/user-event'
import { BLOCKS } from '@tis3a/contracts'
import type {
  AreaDto,
  BlockSettingDto,
  BlockSettingsUpdateRequest,
  PlanCreateRequest,
  PlanDto,
  TaskDto,
  TaskUpdateRequest,
} from '@tis3a/contracts'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { PlanForm } from '@/features/plans'
import type { PlanFormMode } from '@/features/plans'
import type { PlanFormValues } from '@/shared/types'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture, weekFixture } from '../../../mocks/fixtures/plans'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const WEEK = '2026-12-21'
const GOAL = 'ما الذي يجعل هذا الأسبوع ناجحًا؟'
const TASK_ID = 'be607f80-9203-4eb4-9fc5-e708192a3b4c'

interface Api {
  areas?: AreaDto[]
  tasks?: TaskDto[]
  previous?: PlanDto | null
  createError?: { status: number; key: string }
}

// The focus and rest of `dayFixture`.
const REST: readonly string[] = ['before_fajr', 'after_asr', 'after_isha']

function mockApi({
  areas = areasFixture(),
  tasks = [taskFixture()],
  previous = null,
  createError,
}: Api = {}) {
  const creates: PlanCreateRequest[] = []
  let blocks: BlockSettingDto[] = BLOCKS.map((block) => ({
    block,
    type: REST.includes(block) ? 'rest' : 'focus',
  }))
  server.use(
    http.get(url('/areas/list'), () => HttpResponse.json({ data: areas })),
    http.get(url('/tasks/list'), () => HttpResponse.json({ data: tasks })),
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/days/range'), ({ request }) =>
      HttpResponse.json({
        data: weekFixture(new URL(request.url).searchParams.get('from') ?? ''),
      }),
    ),
    http.get(url('/blocks/settings'), () =>
      HttpResponse.json({ data: blocks }),
    ),
    http.put(url('/blocks/settings'), async ({ request }) => {
      blocks = ((await request.json()) as BlockSettingsUpdateRequest).blocks
      return HttpResponse.json({ data: blocks })
    }),
    http.get(url('/plans/get/:weekStart'), () =>
      HttpResponse.json({ data: previous }),
    ),
    http.post(url('/plans/create'), async ({ request }) => {
      const body = (await request.json()) as PlanCreateRequest
      creates.push(body)
      if (createError) {
        return HttpResponse.json(errorFixture('plans', createError.key), {
          status: createError.status,
        })
      }
      return HttpResponse.json(
        { data: planFixture({ weekStart: WEEK, goalText: body.goalText }) },
        { status: 201 },
      )
    }),
  )
  return creates
}

async function renderForm(mode: PlanFormMode = 'first') {
  const onSaved = vi.fn()
  await renderWithRouter(
    <PlanForm mode={mode} weekStart={WEEK} onSaved={onSaved} />,
  )
  await screen.findByLabelText(GOAL)
  return onSaved
}

const save = () => screen.getByRole('button', { name: 'بدء الأسبوع' })
const given = (points: number) =>
  screen.getByRole('img', { name: `وُزّعت ${points} من 9 نقاط` })
const openTasks = (user: UserEvent) =>
  user.click(screen.getByRole('button', { name: 'أضف مهمة' }))
const stepper = (area: string) =>
  screen.getByRole('group', { name: `نقاط ${area}` })
async function addPoints(user: UserEvent, area: string, count: number) {
  for (let i = 0; i < count; i += 1) {
    await user.click(
      within(stepper(area)).getByRole('button', { name: 'زيادة' }),
    )
  }
}

/** The width where the calendar is a table. */
const onDesktop = () =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(min-width: 64rem)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))

describe('PlanForm', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    // Radix measures its checkbox; jsdom has no ResizeObserver.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
  })
  afterEach(restoreBrowserGlobals)

  it('shows the pending state while its data loads', async () => {
    mockApi()
    server.use(
      http.get(url('/areas/list'), async () => {
        await delay('infinite')
        return HttpResponse.json({ data: [] })
      }),
    )
    await renderWithRouter(
      <PlanForm mode="first" weekStart={WEEK} onSaved={vi.fn()} />,
    )
    expect(await screen.findByLabelText('جارٍ التنفيذ…')).toBeInTheDocument()
    expect(screen.queryByLabelText(GOAL)).toBeNull()
  })

  it('shows the catalogue message with a retry when loading fails', async () => {
    mockApi()
    let fail = true
    server.use(
      http.get(url('/areas/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: areasFixture() }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(
      <PlanForm mode="first" weekStart={WEEK} onSaved={vi.fn()} />,
    )
    expect(
      await screen.findByText(
        'تعذّر تحميل بيانات الخطة. ليست لديك صلاحية لهذا الإجراء.',
      ),
    ).toBeVisible()
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByLabelText(GOAL)).toBeVisible()
  })

  it('disables Save with 9 points and a 9-character goal', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText(GOAL), '123456789')
    await addPoints(user, 'العمل', 9)
    expect(given(9)).toBeVisible()
    expect(save()).toBeDisabled()
    expect(screen.getByText('اكتب ما يجعل أسبوعك ناجحًا')).toBeVisible()
    await user.type(screen.getByLabelText(GOAL), '0')
    expect(save()).toBeEnabled()
  })

  it('disables Save with 8 points and stops + at 9', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText(GOAL), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 5)
    await addPoints(user, 'الدراسة', 3)
    expect(given(8)).toBeVisible()
    expect(save()).toBeDisabled()
    expect(screen.getByText('بقيت نقطة واحدة لتوزّعها')).toBeVisible()

    await addPoints(user, 'الدراسة', 1)
    expect(save()).toBeEnabled()
    const plus = within(stepper('العمل')).getByRole('button', { name: 'زيادة' })
    expect(plus).toHaveAttribute('aria-disabled', 'true')
    // A 10th point is refused: the total stays 9.
    await user.click(plus)
    expect(given(9)).toBeVisible()
  })

  it('shows hours per area next to its points', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await addPoints(user, 'العمل', 3)
    // 3 of 9 points of the 19 h target: 390 minutes.
    expect(
      within(screen.getAllByRole('listitem')[0]!).getByText('6 س 30 د'),
    ).toBeVisible()
  })

  it('says a short week is short and plans its days only', async () => {
    mockApi()
    const { settings } = meFixture()
    server.use(
      http.get(url('/me'), () =>
        HttpResponse.json({
          data: meFixture({
            settings: {
              ...settings,
              weekStartDow: 0,
              weekStartNext: { dow: 2, from: '2026-12-23' },
            },
          }),
        }),
      ),
    )
    await renderForm()
    expect(
      screen.getByText(
        'هذا الأسبوع قصير (21 – 22 ديسمبر)، فهدفه 5 س 30 د فقط.',
      ),
    ).toBeVisible()
  })

  it('sends through `send` instead of creating, with Back on the button line', async () => {
    const creates = mockApi()
    const send = vi.fn((body: PlanCreateRequest) =>
      Promise.resolve(
        planFixture({ weekStart: WEEK, goalText: body.goalText }),
      ),
    )
    const onSaved = vi.fn()
    const user = userEvent.setup()
    await renderWithRouter(
      <PlanForm
        mode="first"
        weekStart={WEEK}
        send={send}
        onSaved={onSaved}
        back={<button type="button">رجوع</button>}
      />,
    )
    await user.type(await screen.findByLabelText(GOAL), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    expect(screen.getByRole('button', { name: 'رجوع' })).toBeVisible()
    await user.click(save())
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        weekStart: WEEK,
        goalText: 'إنهاء الفصل الأول',
      }),
    )
    expect(creates).toEqual([])
  })

  it('leaves out a failed send that another part of the page shows', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderWithRouter(
      <PlanForm
        mode="first"
        weekStart={WEEK}
        send={() => Promise.reject(new Error('shown elsewhere'))}
        isShownElsewhere={() => true}
        onSaved={vi.fn()}
      />,
    )
    await user.type(await screen.findByLabelText(GOAL), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    await waitFor(() => expect(save()).toBeEnabled())
    expect(screen.queryByText('تعذّر إكمال العملية. حاول مرة أخرى.')).toBeNull()
  })

  it('starts from a kept draft and reports each change', async () => {
    mockApi({ tasks: [taskFixture({ id: TASK_ID })] })
    const onDraftChange = vi.fn()
    const user = userEvent.setup()
    await renderWithRouter(
      <PlanForm
        mode="first"
        weekStart={WEEK}
        onSaved={vi.fn()}
        draft={{
          goalText: 'إنهاء الفصل الأول',
          // The second goal task was done since: it is dropped.
          goalTaskIds: [TASK_ID, 'gone-task'],
          newGoalTasks: [],
          points: { [WORK_ID]: 9 },
          drafts: [],
          scheduleMode: 'own',
        }}
        onDraftChange={onDraftChange}
      />,
    )
    expect(await screen.findByLabelText(GOAL)).toHaveValue('إنهاء الفصل الأول')
    expect(given(9)).toBeVisible()
    expect(onDraftChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ goalTaskIds: [TASK_ID] }),
    )
    await user.type(screen.getByLabelText(GOAL), '!')
    expect(onDraftChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ goalText: 'إنهاء الفصل الأول!' }),
    )
  })

  it('settles when the page feeds each draft back in', async () => {
    mockApi()
    const renders = { count: 0 }
    // The wrap-up keeps the draft in a store and passes it back on every render.
    function Page() {
      const [draft, setDraft] = useState<PlanFormValues | null>(null)
      renders.count += 1
      return (
        <PlanForm
          mode="first"
          weekStart={WEEK}
          onSaved={vi.fn()}
          draft={draft}
          onDraftChange={setDraft}
        />
      )
    }
    const user = userEvent.setup()
    await renderWithRouter(<Page />)
    await user.type(await screen.findByLabelText(GOAL), 'أ')
    const settled = renders.count
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(renders.count).toBe(settled)
    expect(screen.getByLabelText(GOAL)).toHaveValue('أ')
  })

  it('creates new goal tasks and draft areas with the plan in one request', async () => {
    const creates = mockApi()
    const user = userEvent.setup()
    const onSaved = await renderForm()

    await user.type(screen.getByLabelText(GOAL), 'إنهاء الفصل الأول')
    await openTasks(user)
    await user.click(
      screen.getByRole('button', { name: 'اختر كتابة صفحة الهبوط' }),
    )
    await user.type(
      screen.getByLabelText('مهمة للهدف'),
      'مراجعة المسودة{Enter}',
    )
    await user.click(screen.getByRole('button', { name: 'مجال جديد' }))
    const draftName = screen.getByLabelText('اسم المجال الجديد')
    expect(draftName).toHaveFocus()
    await addPoints(user, 'العمل', 6)
    await addPoints(user, 'مجال جديد', 3)
    expect(save()).toBeDisabled()
    expect(screen.getByText('سمِّ كل مجال جديد قبل الحفظ.')).toBeVisible()

    await user.type(draftName, 'الرياضة')
    await user.click(save())

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(creates).toEqual([
      {
        weekStart: WEEK,
        goalText: 'إنهاء الفصل الأول',
        goalTaskIds: [TASK_ID],
        newGoalTasks: ['مراجعة المسودة'],
        points: [
          { areaId: WORK_ID, points: 6 },
          { areaId: STUDY_ID, points: 0 },
        ],
        newAreas: [{ name: 'الرياضة', points: 3 }],
        scheduleMode: 'arrange',
      },
    ])
  })

  it('finds an open task by its words, and picks it when they are the same', async () => {
    mockApi({
      tasks: [
        taskFixture(),
        taskFixture({ id: 'other', title: 'حل التمارين', areaId: STUDY_ID }),
      ],
    })
    const user = userEvent.setup()
    await renderForm()
    await openTasks(user)
    const field = screen.getByLabelText('مهمة للهدف')
    await user.type(field, 'حل')
    expect(
      screen.queryByRole('button', { name: 'اختر كتابة صفحة الهبوط' }),
    ).toBeNull()
    await user.type(field, ' التمارين{Enter}')
    expect(
      screen.getByRole('button', { name: 'إزالة حل التمارين من الهدف' }),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'اختر حل التمارين' }),
    ).toBeNull()
  })

  it('fills the calendar as the points are given', async () => {
    onDesktop()
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    const grid = screen.getByRole('table', {
      name: 'توزيع فترات التركيز على أيام الأسبوع',
    })
    // 7 days + the header row.
    expect(within(grid).getAllByRole('row')).toHaveLength(8)
    expect(within(grid).queryByText('العمل')).toBeNull()
    await addPoints(user, 'العمل', 6)
    await addPoints(user, 'الدراسة', 3)
    // 6 points are 12 h 30 and 3 are 6 h 30: sessions of 90 minutes, and one of 30 each.
    expect(within(grid).getAllByText('الدراسة')).toHaveLength(5)
    expect(within(grid).getAllByText('العمل')).toHaveLength(9)
    await user.click(screen.getByRole('radio', { name: 'ساعاتي فقط' }))
    expect(within(grid).queryByText('العمل')).toBeNull()
  })

  it('switches one side of a prayer to rest and back', async () => {
    onDesktop()
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await addPoints(user, 'العمل', 9)
    const evening = screen.getByRole('button', { name: /^بعد المغرب/ })
    expect(evening).toHaveTextContent('تركيز')
    await user.click(evening)
    await waitFor(() => expect(evening).toHaveTextContent('راحة'))
    const rests = () => screen.getAllByRole('cell', { name: 'راحة' })
    expect(rests()).toHaveLength(14)
    await user.click(evening)
    await waitFor(() => expect(evening).toHaveTextContent('تركيز'))
    expect(rests()).toHaveLength(7)
  })

  it('names the hours that find no room', async () => {
    onDesktop()
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await addPoints(user, 'العمل', 9)
    expect(screen.queryByText(/لا مكان/)).toBeNull()
    await user.click(screen.getByRole('button', { name: /^بعد الفجر/ }))
    await user.click(screen.getByRole('button', { name: /^قبل الظهر/ }))
    // 7 evenings of an hour, for 19 hours.
    expect(await screen.findByText(/لا مكان لـ12 س من/)).toBeVisible()
  })

  it('takes the unticked open tasks of last week out of this one', async () => {
    mockApi({
      previous: planFixture(),
      tasks: [
        taskFixture({ id: 'kept', title: 'إرسال الفاتورة', thisWeek: true }),
        taskFixture({ id: 'left', title: 'ربط الدومين', thisWeek: true }),
        taskFixture({ id: 'later', title: 'فكرة لاحقة', thisWeek: false }),
      ],
    })
    const updates: [string, TaskUpdateRequest][] = []
    server.use(
      http.put(url('/tasks/update/:id'), async ({ params, request }) => {
        updates.push([
          String(params.id),
          (await request.json()) as TaskUpdateRequest,
        ])
        return HttpResponse.json({ data: taskFixture() })
      }),
    )
    const user = userEvent.setup()
    const onSaved = await renderForm()
    expect(
      screen.getByText('هدف الأسبوع الماضي: إطلاق النسخة الأولى من الموقع'),
    ).toBeVisible()
    // Only this week's tasks: «فكرة لاحقة» is not one.
    expect(screen.getAllByRole('checkbox')).toHaveLength(2)
    expect(
      screen.getByRole('checkbox', {
        name: 'إبقاء «إرسال الفاتورة» في هذا الأسبوع',
      }),
    ).toBeChecked()
    await user.click(
      screen.getByRole('checkbox', {
        name: 'إبقاء «ربط الدومين» في هذا الأسبوع',
      }),
    )
    await user.type(screen.getByLabelText(GOAL), 'إنهاء الفصل الأول')
    await user.click(save())
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
    expect(updates).toEqual([['left', { thisWeek: false, isGoal: false }]])
  })

  it('offers common areas to a user who has none', async () => {
    const creates = mockApi({ areas: [], tasks: [] })
    const user = userEvent.setup()
    await renderForm()
    await user.click(screen.getByRole('button', { name: 'الأسرة' }))
    expect(screen.queryByRole('button', { name: 'الأسرة' })).toBeNull()
    await addPoints(user, 'الأسرة', 9)
    await user.type(screen.getByLabelText(GOAL), 'وقت أطول مع الأسرة')
    await user.click(save())
    await waitFor(() => expect(creates).toHaveLength(1))
    expect(creates[0]?.newAreas).toEqual([{ name: 'الأسرة', points: 9 }])
  })

  it("prefills this week's points and shows its goal faded in next mode", async () => {
    mockApi({ previous: planFixture() })
    await renderWithRouter(
      <PlanForm mode="next" weekStart={WEEK} onSaved={vi.fn()} />,
    )
    expect(
      await screen.findByText('هدف هذا الأسبوع: إطلاق النسخة الأولى من الموقع'),
    ).toBeVisible()
    expect(given(9)).toBeVisible()
    await userEvent.click(
      within(stepper('العمل')).getByRole('button', { name: 'إنقاص' }),
    )
    expect(screen.getByText(/كانت 6/)).toBeVisible()
    expect(screen.getByRole('radio', { name: 'ساعاتي فقط' })).toBeChecked()
    expect(save()).toBeDisabled()
  })

  it('shows what each area got in the week under review, and offers fewer hours after a light one', async () => {
    mockApi({ previous: planFixture() })
    const targets: unknown[] = []
    server.use(
      http.put(url('/me/settings'), async ({ request }) => {
        targets.push(await request.json())
        return HttpResponse.json({ data: meFixture().settings })
      }),
    )
    const user = userEvent.setup()
    await renderWithRouter(
      <PlanForm
        mode="next"
        weekStart={WEEK}
        worked={{ [WORK_ID]: 120 }}
        light
        along={[{ id: 'a', title: 'تصميم الشعار', swatch: 'violet' }]}
      />,
    )
    expect(await screen.findByText('عملت 2 س الأسبوع الماضي')).toBeVisible()
    expect(screen.getByText('لم تعمل عليه الأسبوع الماضي')).toBeVisible()
    expect(screen.getByText('تصميم الشعار')).toBeVisible()
    const offers = within(
      screen.getByRole('radiogroup', {
        name: 'كم ساعة تناسبك الأسبوع القادم؟',
      }),
    ).getAllByRole('radio')
    expect(offers).toHaveLength(3)
    await user.click(offers[0]!)
    await waitFor(() => expect(targets).toHaveLength(1))
    // The offer stays, on the hours taken.
    expect(offers[0]).toBeChecked()
  })

  it('maps a goal error from the server to the goal field', async () => {
    mockApi({ createError: { status: 422, key: 'goalTooShort' } })
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText(GOAL), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    const goal = screen.getByLabelText(GOAL)
    await waitFor(() => expect(goal).toHaveAttribute('aria-invalid', 'true'))
    expect(goal).toHaveAccessibleDescription('اكتب هدفًا من 10 أحرف على الأقل.')
  })

  it('maps a points error from the server to the points', async () => {
    mockApi({ createError: { status: 409, key: 'pointsNotNine' } })
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText(GOAL), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'وزّع 9 نقاط بالضبط.',
    )
  })

  it('keeps focus in place when a task is picked and its chip removed', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await openTasks(user)
    await user.click(
      screen.getByRole('button', { name: 'اختر كتابة صفحة الهبوط' }),
    )
    expect(screen.getByLabelText('مهمة للهدف')).toHaveFocus()
    await user.click(
      screen.getByRole('button', { name: 'إزالة كتابة صفحة الهبوط من الهدف' }),
    )
    expect(screen.getByRole('button', { name: 'إغلاق' })).toHaveFocus()
  })

  it('shows any other save error above Save', async () => {
    mockApi({ createError: { status: 409, key: 'alreadyExists' } })
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText(GOAL), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    expect(await screen.findByText('لهذا الأسبوع خطة بالفعل.')).toBeVisible()
  })
})
