import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  PlanCreateRequest,
  PlanStatus,
  ReviewCompleteRequest,
  WeekRecapDto,
} from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { WrapUpPage } from '@/features/wrapup'
import { AppToaster } from '@/shared/components/common/AppToaster'
import type { NextWeekInput } from '@/features/wrapup'
import { useWrapUpStore } from '@/features/wrapup/stores/wrapup-store'
import { errorMessage } from '@/shared/i18n/t'
import type { PlanFormValues } from '@/shared/types'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { todayFixture } from '../../../mocks/fixtures/today'
import { CARRY_TASK_ID, recapFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const WEEK = '2026-12-14'
const NEXT = '2026-12-21'

const DRAFT: PlanFormValues = {
  goalText: '',
  goalTaskIds: [],
  newGoalTasks: [],
  points: {},
  drafts: [],
  scheduleMode: 'arrange',
}

const NEXT_PLAN: PlanCreateRequest = {
  weekStart: NEXT,
  goalText: 'إنهاء الفصل الأول',
  goalTaskIds: [],
  newGoalTasks: [],
  points: [{ areaId: WORK_ID, points: 9 }],
  newAreas: [],
  scheduleMode: 'arrange',
}

interface Api {
  recap?: WeekRecapDto | (() => Response)
  complete?: () => Response
  /** Today's local date as the server gives it. */
  date?: string
  /** Plan status per week start; a week left out has no plan. */
  plans?: Record<string, PlanStatus>
}

function mockApi({
  recap = recapFixture(),
  complete,
  date = '2026-12-20',
  plans = { [WEEK]: 'active' },
}: Api = {}) {
  const completes: ReviewCompleteRequest[] = []
  const recapCalls = { count: 0 }
  server.use(
    http.get(url('/me'), () =>
      HttpResponse.json({
        data: meFixture({
          settings: { ...meFixture().settings, timezone: 'Africa/Algiers' },
        }),
      }),
    ),
    http.get(url('/today'), () =>
      HttpResponse.json({ data: todayFixture({ date }) }),
    ),
    http.get(url('/plans/get/:weekStart'), ({ params }) => {
      const status = plans[String(params.weekStart)]
      return HttpResponse.json({
        data: status
          ? planFixture({ weekStart: String(params.weekStart), status })
          : null,
      })
    }),
    http.get(url(`/weeks/recap/${WEEK}`), () => {
      recapCalls.count += 1
      return typeof recap === 'function'
        ? recap()
        : HttpResponse.json({ data: recap })
    }),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.post(url(`/reviews/complete/${WEEK}`), async ({ request }) => {
      completes.push((await request.json()) as ReviewCompleteRequest)
      return (
        complete?.() ??
        HttpResponse.json(
          {
            data: {
              weekStart: WEEK,
              verdict: 'partly',
              carriedTaskIds: [],
              droppedTaskIds: [],
              completedAt: '2026-12-20T10:00:00Z',
              mismatchHint: false,
              nextPlan: planFixture({ weekStart: NEXT }),
            },
          },
          { status: 201 },
        )
      )
    }),
  )
  return { completes, recapCalls }
}

/** Stands in for the plan form: shows its week and sends a fixed plan, keeping the error it gets. */
function FakePlanForm({
  weekStart,
  send,
  onSaved,
  back,
  isShownElsewhere,
  draft,
  onDraftChange,
}: NextWeekInput) {
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <div>
      <p>plan form {weekStart}</p>
      <input
        aria-label="هدف الأسبوع"
        defaultValue={draft?.goalText ?? ''}
        onChange={(event) =>
          onDraftChange({ ...DRAFT, goalText: event.target.value })
        }
      />
      {failed ? <p>plan error {failed}</p> : null}
      {back}
      <button
        type="button"
        onClick={() =>
          void send(NEXT_PLAN).then(onSaved, (error: unknown) =>
            setFailed(isShownElsewhere(error) ? null : errorMessage(error)),
          )
        }
      >
        بدء الأسبوع 52
      </button>
    </div>
  )
}

const renderPage = () =>
  renderWithRouter(
    <>
      <WrapUpPage nextWeek={(input) => <FakePlanForm {...input} />} />
      <AppToaster />
    </>,
  )

const next = () => screen.getByRole('button', { name: 'التالي' })
const back = () => screen.getByRole('button', { name: 'رجوع' })
const currentStep = () =>
  within(screen.getByRole('list', { name: 'خطوات المراجعة' }))
    .getAllByRole('listitem')
    .find((item) => item.getAttribute('aria-current') === 'step')

async function toNextWeek(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('radio', { name: 'جزئيًا' }))
  await user.click(next())
  await user.click(next())
}

describe('WrapUpPage', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    useWrapUpStore.getState().reset()
  })
  afterEach(restoreBrowserGlobals)

  it('shows the pending state while the recap loads', async () => {
    mockApi({ recap: () => new Promise<Response>(() => {}) as never })
    await renderPage()
    expect(screen.getByLabelText('جارٍ التنفيذ…')).toBeVisible()
  })

  it('shows the error with a retry, and retries', async () => {
    let fail = true
    mockApi({
      recap: () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 })
          : HttpResponse.json({ data: recapFixture() }),
    })
    const user = userEvent.setup()
    await renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر إكمال العملية. حاول مرة أخرى.',
    )
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(
      await screen.findByRole('heading', { name: 'مراجعة الأسبوع 51' }),
    ).toBeVisible()
  })

  it('shows the empty state when the week has no plan', async () => {
    mockApi({
      recap: () =>
        HttpResponse.json(errorFixture('plans', 'notFound'), { status: 404 }),
    })
    await renderPage()
    expect(await screen.findByText('لا خطة لهذا الأسبوع')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'الانتقال إلى اليوم' }),
    ).toHaveAttribute('href', '/today')
  })

  it('shows hours against the plan, the priority gap and the goal', async () => {
    mockApi()
    await renderPage()
    expect(
      await screen.findByRole('heading', { name: 'مراجعة الأسبوع 51' }),
    ).toBeVisible()
    expect(screen.getByText('ثم الأسبوع 52')).toBeVisible()
    expect(currentStep()).toHaveTextContent('ملخّص')
    expect(screen.getByText('8 س من 12 س 30 د')).toBeVisible()
    expect(screen.getByText('خطّطت 67% · سجّلت 80%')).toBeVisible()
    expect(screen.getByText('إطلاق النسخة الأولى من الموقع')).toBeVisible()
    expect(screen.getByText('مهام الهدف: 1 من 2')).toBeVisible()
  })

  it('says so when the week has no areas', async () => {
    mockApi({ recap: recapFixture({ areas: [] }) })
    await renderPage()
    expect(await screen.findByText('لا مجالات في هذا الأسبوع.')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'فجوة الأولويات' })).toBeNull()
  })

  it('asks for a verdict before Next and hints at a mismatch', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('button', { name: 'التالي' }))
    expect(screen.getByRole('alert')).toHaveTextContent('اختر إجابة لتتابع.')
    expect(currentStep()).toHaveTextContent('ملخّص')
    await user.click(screen.getByRole('radio', { name: 'تحقّق' }))
    expect(
      screen.getByText('قلتَ إن الهدف تحقّق، وبعض مهامه ما زالت مفتوحة.'),
    ).toBeVisible()
    await user.click(screen.getByRole('radio', { name: 'جزئيًا' }))
    expect(screen.queryByText(/قلتَ إن الهدف/)).toBeNull()
  })

  it('lists open tasks by area, all ticked', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'جزئيًا' }))
    await user.click(next())
    expect(currentStep()).toHaveTextContent('ترحيل')
    expect(screen.getByRole('heading', { name: 'العمل' })).toBeVisible()
    expect(
      screen.getByRole('checkbox', { name: 'ترحيل «تصميم الشعار»' }),
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', { name: 'ترحيل «قراءة الفصل الثالث»' }),
    ).toBeChecked()
  })

  it('says so when nothing is left to carry over', async () => {
    mockApi({ recap: recapFixture({ carryOver: [] }) })
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'جزئيًا' }))
    await user.click(next())
    expect(screen.getByText('أنجزتَ كل ما خطّطته هذا الأسبوع.')).toBeVisible()
  })

  it('keeps the choices when leaving mid-flow and coming back', async () => {
    mockApi()
    const user = userEvent.setup()
    const { unmount } = await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'لم يتحقّق' }))
    await user.click(next())
    await user.click(
      screen.getByRole('checkbox', { name: 'ترحيل «قراءة الفصل الثالث»' }),
    )
    unmount()

    await renderPage()
    expect(
      await screen.findByRole('checkbox', {
        name: 'ترحيل «قراءة الفصل الثالث»',
      }),
    ).not.toBeChecked()
    expect(currentStep()).toHaveTextContent('ترحيل')
    await user.click(back())
    expect(screen.getByRole('radio', { name: 'لم يتحقّق' })).toBeChecked()
  })

  it('plans next week, sends the verdict and carry-over, then goes to Today with a toast', async () => {
    const { completes } = mockApi()
    const user = userEvent.setup()
    const { router } = await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'جزئيًا' }))
    await user.click(next())
    await user.click(
      screen.getByRole('checkbox', { name: 'ترحيل «قراءة الفصل الثالث»' }),
    )
    await user.click(next())
    expect(currentStep()).toHaveTextContent('الأسبوع القادم')
    expect(screen.getByText(`plan form ${NEXT}`)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'التالي' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'بدء الأسبوع 52' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(completes).toEqual([
      { verdict: 'partly', carryTaskIds: [CARRY_TASK_ID], nextPlan: NEXT_PLAN },
    ])
    expect((await screen.findAllByText('الأسبوع 52 جاهز'))[0]).toBeVisible()
    await waitFor(() => expect(useWrapUpStore.getState().key).toBeNull())
  })

  it("keeps next week's plan draft when leaving and coming back", async () => {
    mockApi()
    const user = userEvent.setup()
    const { unmount } = await renderPage()
    await toNextWeek(user)
    await user.type(screen.getByLabelText('هدف الأسبوع'), 'إنهاء الفصل الأول')
    unmount()

    await renderPage()
    expect(await screen.findByLabelText('هدف الأسبوع')).toHaveValue(
      'إنهاء الفصل الأول',
    )
    expect(currentStep()).toHaveTextContent('الأسبوع القادم')
  })

  it('wraps up last week first while it is still open', async () => {
    mockApi({
      date: '2026-12-22',
      plans: { [WEEK]: 'active', [NEXT]: 'active' },
    })
    await renderPage()
    expect(
      await screen.findByRole('heading', { name: 'مراجعة الأسبوع 51' }),
    ).toBeVisible()
    expect(screen.getByText(`plan form ${NEXT}`)).toBeInTheDocument()
  })

  it('says the week is done once it is wrapped up', async () => {
    mockApi({ plans: { [WEEK]: 'wrapped' } })
    await renderPage()
    expect(await screen.findByText('اكتملت مراجعة الأسبوع 51')).toBeVisible()
    expect(
      screen.getByText('خطة الأسبوع 52 جاهزة. تابع من «اليوم».'),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'الانتقال إلى اليوم' }),
    ).toHaveAttribute('href', '/today')
  })

  it('shows a carry-over error on its step, refreshes the list and keeps every choice', async () => {
    const { recapCalls } = mockApi({
      complete: () =>
        HttpResponse.json(errorFixture('reviews', 'carryInvalid'), {
          status: 422,
        }),
    })
    const user = userEvent.setup()
    await renderPage()
    await toNextWeek(user)
    const before = recapCalls.count
    await user.click(screen.getByRole('button', { name: 'بدء الأسبوع 52' }))
    await waitFor(() => expect(currentStep()).toHaveTextContent('ترحيل'))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'تغيّرت مهام هذا الأسبوع. راجع الترحيل وحاول مرة أخرى.',
    )
    expect(recapCalls.count).toBeGreaterThan(before)
    expect(screen.queryByText(/plan error/)).toBeNull()
    await user.click(back())
    expect(screen.getByRole('radio', { name: 'جزئيًا' })).toBeChecked()
  })

  it('leaves a plan error on the next-week step', async () => {
    mockApi({
      complete: () =>
        HttpResponse.json(errorFixture('plans', 'pointsNotNine'), {
          status: 422,
        }),
    })
    const user = userEvent.setup()
    await renderPage()
    await toNextWeek(user)
    await user.click(screen.getByRole('button', { name: 'بدء الأسبوع 52' }))
    expect(
      await screen.findByText('plan error وزّع 9 نقاط بالضبط.'),
    ).toBeVisible()
    expect(currentStep()).toHaveTextContent('الأسبوع القادم')
  })
})
