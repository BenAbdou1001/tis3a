import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UserEvent } from '@testing-library/user-event'
import type {
  AreaDto,
  PlanCreateRequest,
  PlanDto,
  TaskDto,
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
const TASK_ID = 'be607f80-9203-4eb4-9fc5-e708192a3b4c'

interface Api {
  areas?: AreaDto[]
  tasks?: TaskDto[]
  previous?: PlanDto | null
  createError?: { status: number; key: string }
}

function mockApi({
  areas = areasFixture(),
  tasks = [taskFixture()],
  previous = null,
  createError,
}: Api = {}) {
  const creates: PlanCreateRequest[] = []
  server.use(
    http.get(url('/areas/list'), () => HttpResponse.json({ data: areas })),
    http.get(url('/tasks/list'), () => HttpResponse.json({ data: tasks })),
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/days/range'), ({ request }) =>
      HttpResponse.json({
        data: weekFixture(new URL(request.url).searchParams.get('from') ?? ''),
      }),
    ),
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
  await screen.findByLabelText('هدف الأسبوع')
  return onSaved
}

const save = () => screen.getByRole('button', { name: 'بدء الأسبوع' })
const stepper = (area: string) =>
  screen.getByRole('group', { name: `نقاط ${area}` })
async function addPoints(user: UserEvent, area: string, count: number) {
  for (let i = 0; i < count; i += 1) {
    await user.click(
      within(stepper(area)).getByRole('button', { name: 'زيادة' }),
    )
  }
}

describe('PlanForm', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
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
    expect(screen.queryByLabelText('هدف الأسبوع')).toBeNull()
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
    expect(await screen.findByLabelText('هدف الأسبوع')).toBeVisible()
  })

  it('disables Save with 9 points and a 9-character goal', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText('هدف الأسبوع'), '123456789')
    await addPoints(user, 'العمل', 9)
    expect(screen.getByLabelText('مجموع النقاط')).toHaveTextContent('9 / 9')
    expect(save()).toBeDisabled()
    await user.type(screen.getByLabelText('هدف الأسبوع'), '0')
    expect(save()).toBeEnabled()
  })

  it('disables Save with 8 points and stops + at 9', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText('هدف الأسبوع'), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 5)
    await addPoints(user, 'الدراسة', 3)
    expect(screen.getByLabelText('مجموع النقاط')).toHaveTextContent('8 / 9')
    expect(save()).toBeDisabled()
    expect(screen.getByText('وزّع 9 نقاط بالضبط للحفظ.')).toBeVisible()

    await addPoints(user, 'الدراسة', 1)
    expect(save()).toBeEnabled()
    const plus = within(stepper('العمل')).getByRole('button', { name: 'زيادة' })
    expect(plus).toHaveAttribute('aria-disabled', 'true')
    // A 10th point is refused: the total stays 9.
    await user.click(plus)
    expect(screen.getByLabelText('مجموع النقاط')).toHaveTextContent('9 / 9')
  })

  it('shows hours per area next to its points', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await addPoints(user, 'العمل', 3)
    // 3 of 9 points of the 19 h target: 390 minutes.
    expect(screen.getByText('~6.5 س')).toBeVisible()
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
    await user.type(
      await screen.findByLabelText('هدف الأسبوع'),
      'إنهاء الفصل الأول',
    )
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
    await user.type(
      await screen.findByLabelText('هدف الأسبوع'),
      'إنهاء الفصل الأول',
    )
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
    expect(await screen.findByLabelText('هدف الأسبوع')).toHaveValue(
      'إنهاء الفصل الأول',
    )
    expect(screen.getByLabelText('مجموع النقاط')).toHaveTextContent('9 / 9')
    expect(onDraftChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ goalTaskIds: [TASK_ID] }),
    )
    await user.type(screen.getByLabelText('هدف الأسبوع'), '!')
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
    await user.type(await screen.findByLabelText('هدف الأسبوع'), 'أ')
    const settled = renders.count
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(renders.count).toBe(settled)
    expect(screen.getByLabelText('هدف الأسبوع')).toHaveValue('أ')
  })

  it('creates new goal tasks and draft areas with the plan in one request', async () => {
    const creates = mockApi()
    const user = userEvent.setup()
    const onSaved = await renderForm()

    await user.type(screen.getByLabelText('هدف الأسبوع'), 'إنهاء الفصل الأول')
    await user.click(
      screen.getByRole('button', { name: 'اختر كتابة صفحة الهبوط' }),
    )
    await user.type(
      screen.getByLabelText('مهمة هدف جديدة'),
      'مراجعة المسودة{Enter}',
    )
    await user.click(screen.getByRole('button', { name: 'إضافة مجال' }))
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

  it('filters the open tasks by the search text', async () => {
    mockApi({
      tasks: [
        taskFixture(),
        taskFixture({ id: 'other', title: 'حل التمارين', areaId: STUDY_ID }),
      ],
    })
    const user = userEvent.setup()
    await renderForm()
    expect(screen.getByRole('list', { name: 'الدراسة' })).toBeVisible()
    await user.type(screen.getByLabelText('ابحث في مهامك المفتوحة'), 'التمارين')
    expect(
      screen.queryByRole('button', { name: 'اختر كتابة صفحة الهبوط' }),
    ).toBeNull()
    expect(
      screen.getByRole('button', { name: 'اختر حل التمارين' }),
    ).toBeVisible()
  })

  it('previews the arrange grid with a legend naming each area', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    expect(screen.getByText('امنح مجالاتك نقاطًا لترى الخطة.')).toBeVisible()
    await addPoints(user, 'العمل', 6)
    await addPoints(user, 'الدراسة', 3)

    const grid = screen.getByRole('table', {
      name: 'توزيع فترات التركيز على أيام الأسبوع',
    })
    // 7 days + the header row; 3 focus blocks per day.
    expect(within(grid).getAllByRole('row')).toHaveLength(8)
    expect(within(grid).getAllByRole('cell')).toHaveLength(21)
    const legend = screen.getByRole('list', { name: 'دليل الألوان' })
    expect(within(legend).getByText('العمل')).toBeVisible()
    expect(within(legend).getByText('الدراسة')).toBeVisible()
  })

  it('shows hours per area in own mode', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await addPoints(user, 'العمل', 6)
    await addPoints(user, 'الدراسة', 3)
    await user.click(screen.getByRole('radio', { name: 'ساعاتي فقط' }))
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByText('العمل · ~12.5 س هذا الأسبوع')).toBeVisible()
    expect(screen.getByText('الدراسة · ~6.5 س هذا الأسبوع')).toBeVisible()
  })

  it('shows the empty states without open tasks or areas', async () => {
    mockApi({ areas: [], tasks: [] })
    await renderForm()
    expect(screen.getByText('لا مهام مفتوحة')).toBeVisible()
    expect(screen.getByText('لا مجالات بعد')).toBeVisible()
  })

  it("prefills this week's points and shows its goal faded in next mode", async () => {
    mockApi({ previous: planFixture() })
    await renderWithRouter(
      <PlanForm mode="next" weekStart={WEEK} onSaved={vi.fn()} />,
    )
    expect(
      await screen.findByText('هدف هذا الأسبوع: إطلاق النسخة الأولى من الموقع'),
    ).toBeVisible()
    expect(screen.getByLabelText('مجموع النقاط')).toHaveTextContent('9 / 9')
    expect(screen.getByText('هذا الأسبوع: 6')).toBeVisible()
    expect(screen.getByRole('radio', { name: 'ساعاتي فقط' })).toBeChecked()
    expect(
      screen.getByRole('button', { name: 'بدء الأسبوع 52' }),
    ).toBeDisabled()
  })

  it('maps a goal error from the server to the goal field', async () => {
    mockApi({ createError: { status: 422, key: 'goalTooShort' } })
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText('هدف الأسبوع'), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    const goal = screen.getByLabelText('هدف الأسبوع')
    await waitFor(() => expect(goal).toHaveAttribute('aria-invalid', 'true'))
    expect(goal).toHaveAccessibleDescription('اكتب هدفًا من 10 أحرف على الأقل.')
  })

  it('maps a points error from the server to the points', async () => {
    mockApi({ createError: { status: 409, key: 'pointsNotNine' } })
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText('هدف الأسبوع'), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'وزّع 9 نقاط بالضبط.',
    )
  })

  it('keeps focus on a field when a chip is removed', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderForm()
    await user.click(
      screen.getByRole('button', { name: 'اختر كتابة صفحة الهبوط' }),
    )
    expect(screen.getByLabelText('ابحث في مهامك المفتوحة')).toHaveFocus()
    await user.click(
      screen.getByRole('button', { name: 'إزالة كتابة صفحة الهبوط من الهدف' }),
    )
    expect(screen.getByLabelText('مهمة هدف جديدة')).toHaveFocus()
  })

  it('shows any other save error above Save', async () => {
    mockApi({ createError: { status: 409, key: 'alreadyExists' } })
    const user = userEvent.setup()
    await renderForm()
    await user.type(screen.getByLabelText('هدف الأسبوع'), 'إنهاء الفصل الأول')
    await addPoints(user, 'العمل', 9)
    await user.click(save())
    expect(await screen.findByText('لهذا الأسبوع خطة بالفعل.')).toBeVisible()
  })
})
