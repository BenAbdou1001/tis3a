import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  PlanCreateRequest,
  PlanStatus,
  ReviewCompleteRequest,
  WeekRecapDto,
} from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WrapUpPage } from '@/features/wrapup'
import { AppToaster } from '@/shared/components/common/AppToaster'
import type { NextWeekInput } from '@/features/wrapup'
import { useWrapUpStore } from '@/features/wrapup/stores/wrapup-store'
import { errorMessage } from '@/shared/i18n/t'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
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
  back,
  isShownElsewhere,
  draft,
  onDraftChange,
  worked,
  along,
  guide,
}: NextWeekInput) {
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <div>
      <p>
        plan form {weekStart}, worked {worked[WORK_ID]}, along {along.length}
        {guide ? `, guided after ${guide.before}` : ''}
      </p>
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
          void send(NEXT_PLAN).catch((error: unknown) =>
            setFailed(isShownElsewhere(error) ? null : errorMessage(error)),
          )
        }
      >
        بدء الأسبوع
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

/** Less motion: the film leaves the page to its end at once. */
const calm = (matches = true) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches && query.includes('reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))

const toPlan = () =>
  screen.getByRole('button', { name: 'التالي: الأسبوع القادم' })
const start = () => screen.getByRole('button', { name: 'بدء الأسبوع' })
const task = (title: string) =>
  screen.getByRole('checkbox', { name: `تأتي معك: ${title}` })

describe('WrapUpPage', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    calm()
    // Radix measures its checkbox; jsdom has no ResizeObserver, no scroll.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.stubGlobal('scrollTo', () => {})
    useWrapUpStore.getState().reset()
    useFirstWeekStore.getState().reset()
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
      await screen.findByRole('heading', { name: 'ملخّص أسبوعك' }),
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

  it('replays the days first, and lands on the recap once skipped', async () => {
    calm(false)
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    expect(
      await screen.findByRole('dialog', { name: 'هذا أسبوعك' }),
    ).toBeInTheDocument()
    // The total in the ring counts while a day fills its points.
    const ring = screen.getByRole('dialog').querySelector('[data-ring]')
    await waitFor(() => expect(ring).toHaveTextContent(/^[1-9]/), {
      timeout: 4000,
    })
    await user.click(screen.getByRole('button', { name: 'تخطَّ العرض' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), {
      timeout: 6000,
    })
    expect(screen.getByRole('heading', { name: 'ملخّص أسبوعك' })).toBeVisible()
  }, 10_000)

  it('shows each area against its plan, the days with their lines, and the facts', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    expect(
      await screen.findByRole('img', { name: 'نقاط أسبوعك: 10 س من 19 س' }),
    ).toBeVisible()
    expect(screen.getByText('مضى أسبوعك قريبًا مما خطّطت.')).toBeVisible()
    expect(screen.getByText('من 12 س 30 د')).toBeVisible()
    expect(screen.getByText('بعد الفجر')).toBeVisible()
    expect(screen.getByText('أذكار الصباح')).toBeVisible()
    // The last day with something in it is open.
    expect(screen.getByText('«يوم طويل ومفيد»')).toBeVisible()
    await user.click(screen.getByRole('button', { name: /^الأربعاء/ }))
    expect(screen.getByText('لم تكتب سطرًا هذا اليوم')).toBeVisible()
    expect(screen.getByText('بلا جلسات')).toBeVisible()
  })

  it('has no image to share for a week without sessions', async () => {
    mockApi({
      recap: recapFixture({
        areas: recapFixture().areas.map((a) => ({ ...a, loggedMinutes: 0 })),
        days: recapFixture().days.map((d) => ({ ...d, areas: [] })),
        best: null,
        habit: null,
      }),
    })
    await renderPage()
    expect(await screen.findByText(/^البداية أصغر من الخطة/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'مشاركة' })).toBeNull()
    expect(screen.queryByText('أكثر أيامك تركيزًا')).toBeNull()
  })

  it('opens the next week once the goal has an answer, and hints at a mismatch', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    expect(
      await screen.findByRole('button', { name: 'التالي: الأسبوع القادم' }),
    ).toBeDisabled()
    await user.click(screen.getByRole('radio', { name: 'نعم، تحقّق' }))
    expect(
      screen.getByText('تحقّق الهدف، وبعض مهامه ما زالت مفتوحة.'),
    ).toBeVisible()
    await user.click(screen.getByRole('radio', { name: 'جزء منه' }))
    expect(screen.getByText('ما بقي منه يمكن أن يأتي معك.')).toBeVisible()
    expect(toPlan()).toBeEnabled()
  })

  it('says nothing of tasks when none is open', async () => {
    mockApi({ recap: recapFixture({ carryOver: [] }) })
    await renderPage()
    await screen.findByRole('heading', { name: 'ملخّص أسبوعك' })
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('sends the verdict and carry-over, shows the image, then goes to Today with a toast', async () => {
    const { completes } = mockApi()
    const user = userEvent.setup()
    const { router } = await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'جزء منه' }))
    expect(task('تصميم الشعار')).toBeChecked()
    await user.click(task('قراءة الفصل الثالث'))
    await user.click(toPlan())
    expect(
      await screen.findByText(`plan form ${NEXT}, worked 480, along 1`),
    ).toBeVisible()

    await user.click(start())
    expect(
      await screen.findByRole('dialog', { name: 'أسبوعك صار بطاقة' }),
    ).toBeVisible()
    expect(completes).toEqual([
      { verdict: 'partly', carryTaskIds: [CARRY_TASK_ID], nextPlan: NEXT_PLAN },
    ])
    await user.click(screen.getByRole('button', { name: 'أبقها لنفسك' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect((await screen.findAllByText('الأسبوع القادم جاهز'))[0]).toBeVisible()
    await waitFor(() => expect(useWrapUpStore.getState().key).toBeNull())
  })

  it('keeps the choices and the plan draft when leaving and coming back', async () => {
    mockApi()
    const user = userEvent.setup()
    const { unmount } = await renderPage()
    await user.click(
      await screen.findByRole('radio', { name: 'ليس هذه المرة' }),
    )
    await user.click(toPlan())
    await user.type(
      await screen.findByLabelText('هدف الأسبوع'),
      'إنهاء الفصل الأول',
    )
    unmount()

    await renderPage()
    expect(await screen.findByLabelText('هدف الأسبوع')).toHaveValue(
      'إنهاء الفصل الأول',
    )
    await user.click(screen.getByRole('button', { name: 'رجوع' }))
    expect(screen.getByRole('radio', { name: 'ليس هذه المرة' })).toBeChecked()
  })

  it('leads the first review one step at a time', async () => {
    mockApi()
    useFirstWeekStore
      .getState()
      .update(meFixture().id, { review: '2026-12-15' })
    const user = userEvent.setup()
    const { router } = await renderPage()
    expect(
      await screen.findByRole('heading', { name: 'ملخّص أسبوعك الأول' }),
    ).toBeVisible()
    expect(screen.getByText('هكذا امتلأت نقاطك')).toBeVisible()
    expect(screen.queryByRole('radio', { name: 'جزء منه' })).toBeNull()
    const next = () => screen.getByRole('button', { name: 'التالي' })
    await user.click(next())
    // It waits for the answer.
    await user.click(next())
    await user.click(screen.getByRole('radio', { name: 'جزء منه' }))
    await user.click(next())
    expect(task('تصميم الشعار')).toBeChecked()
    await user.click(next())
    expect(
      await screen.findByText(
        `plan form ${NEXT}, worked 480, along 2, guided after 3`,
      ),
    ).toBeVisible()
    await user.click(start())
    expect(await screen.findByText('شارك أسبوعك مع من تحب')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'أبقها لنفسك' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(useFirstWeekStore.getState().week).toMatchObject({
      review: null,
      today: 'reviewed',
    })
  })

  it('wraps up last week first while it is still open', async () => {
    mockApi({
      date: '2026-12-22',
      plans: { [WEEK]: 'active', [NEXT]: 'active' },
    })
    await renderPage()
    expect(
      await screen.findByRole('heading', { name: 'ملخّص أسبوعك الماضي' }),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'خطّط هذا الأسبوع' }),
    ).toBeVisible()
  })

  it('says the week is done once it is wrapped up', async () => {
    mockApi({ plans: { [WEEK]: 'wrapped' } })
    await renderPage()
    expect(await screen.findByText('اكتملت مراجعة أسبوعك')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'الانتقال إلى اليوم' }),
    ).toHaveAttribute('href', '/today')
  })

  it('goes back to the tasks on a carry-over error, refreshes them and keeps every choice', async () => {
    const { recapCalls } = mockApi({
      complete: () =>
        HttpResponse.json(errorFixture('reviews', 'carryInvalid'), {
          status: 422,
        }),
    })
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'جزء منه' }))
    await user.click(toPlan())
    await screen.findByText(/^plan form/)
    const before = recapCalls.count
    await user.click(start())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تغيّرت مهام هذا الأسبوع. راجع الترحيل وحاول مرة أخرى.',
    )
    expect(recapCalls.count).toBeGreaterThan(before)
    expect(screen.queryByText(/plan error/)).toBeNull()
    expect(screen.getByRole('radio', { name: 'جزء منه' })).toBeChecked()
  })

  it('leaves a plan error on the plan', async () => {
    mockApi({
      complete: () =>
        HttpResponse.json(errorFixture('plans', 'pointsNotNine'), {
          status: 422,
        }),
    })
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('radio', { name: 'جزء منه' }))
    await user.click(toPlan())
    await screen.findByText(/^plan form/)
    await user.click(start())
    expect(
      await screen.findByText('plan error وزّع 9 نقاط بالضبط.'),
    ).toBeVisible()
  })
})
