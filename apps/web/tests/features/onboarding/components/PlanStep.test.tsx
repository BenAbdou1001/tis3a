import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UserEvent } from '@testing-library/user-event'
import type { MeDto, PlanCreateRequest } from '@tis3a/contracts'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OnboardingPage } from '@/features/onboarding'
import type { PlanFormSlot } from '@/features/onboarding'
import { PlanForm } from '@/features/plans'
import { useToastStore } from '@/shared/stores/toast-store'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { planFixture, weekFixture } from '../../../mocks/fixtures/plans'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
// Friday 18 December 2026 in Algiers; the week starts on Monday (0), so it is the week of the 14th.
const NOW = new Date('2026-12-18T10:00:00Z')
const WEEK = '2026-12-14'

const located = (overrides: Partial<MeDto> = {}) =>
  meFixture({
    settings: {
      ...meFixture().settings,
      lat: 36.75,
      lng: 3.06,
      city: 'الجزائر',
      countryCode: 'DZ',
      timezone: 'Africa/Algiers',
    },
    ...overrides,
  })

// What the route puts in the slot.
const planForm: PlanFormSlot = ({ weekStart, onSaved, back }) => (
  <PlanForm mode="first" weekStart={weekStart} onSaved={onSaved} back={back} />
)

function mockApi({
  me = located(),
  saved = false,
}: { me?: MeDto; saved?: boolean } = {}) {
  const creates: PlanCreateRequest[] = []
  const completes: number[] = []
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: me })),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.get(url('/tasks/list'), () =>
      HttpResponse.json({ data: [taskFixture()] }),
    ),
    http.get(url('/days/range'), ({ request }) =>
      HttpResponse.json({
        data: weekFixture(new URL(request.url).searchParams.get('from') ?? ''),
      }),
    ),
    // A plan exists once it is saved, here or before the test (a reload after saving).
    http.get(url('/plans/get/:weekStart'), ({ params }) =>
      HttpResponse.json({
        data:
          saved || creates.length > 0
            ? planFixture({ weekStart: String(params.weekStart) })
            : null,
      }),
    ),
    http.post(url('/plans/create'), async ({ request }) => {
      const body = (await request.json()) as PlanCreateRequest
      creates.push(body)
      return HttpResponse.json(
        { data: planFixture({ weekStart: body.weekStart }) },
        { status: 201 },
      )
    }),
    http.post(url('/me/onboarding/complete'), () => {
      completes.push(1)
      return HttpResponse.json({ data: { ...me, onboarded: true } })
    }),
  )
  return { creates, completes }
}

/** Presses Tab until `target` has focus: proves it is reachable from the keyboard. */
async function tabTo(user: UserEvent, target: HTMLElement) {
  for (let i = 0; i < 80 && document.activeElement !== target; i += 1) {
    await user.tab()
  }
  expect(target).toHaveFocus()
}

async function fillPlan(user: UserEvent) {
  await tabTo(user, await screen.findByLabelText('هدف الأسبوع'))
  await user.keyboard('إنهاء الفصل الأول')
  const plus = screen
    .getByRole('group', { name: 'نقاط العمل' })
    .querySelector<HTMLElement>('[aria-label="زيادة"]')
  if (!plus) {
    throw new Error('no + button')
  }
  await tabTo(user, plus)
  for (let i = 0; i < 9; i += 1) {
    await user.keyboard('{Enter}')
  }
}

describe('OnboardingPage, step 3', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    useToastStore.setState({ current: null })
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  it('plans the current week and finishes onboarding from the keyboard alone', async () => {
    const { creates, completes } = mockApi()
    const user = userEvent.setup()
    const { router, queryClient } = await renderWithRouter(
      <OnboardingPage step={3} planForm={planForm} />,
    )
    expect(screen.getByText('3 من 3')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'خطّط أسبوعك الأول' }),
    ).toBeVisible()

    await fillPlan(user)
    await tabTo(user, screen.getByRole('button', { name: 'بدء الأسبوع' }))
    await user.keyboard('{Enter}')

    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(creates).toHaveLength(1)
    expect(creates[0]?.weekStart).toBe(WEEK)
    expect(completes).toHaveLength(1)
    expect(useToastStore.getState().current?.message).toBe('أسبوعك جاهز')
    // The `_app` guard reads this cache: the user is let into Today.
    expect(queryClient.getQueryData<MeDto>(['me'])?.onboarded).toBe(true)
  })

  it('retries only the finish when it fails after the plan is saved', async () => {
    const { creates } = mockApi()
    let fail = true
    server.use(
      http.post(url('/me/onboarding/complete'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: located({ onboarded: true }) }),
      ),
    )
    const user = userEvent.setup()
    const { router } = await renderWithRouter(
      <OnboardingPage step={3} planForm={planForm} />,
    )
    await fillPlan(user)
    await user.click(screen.getByRole('button', { name: 'بدء الأسبوع' }))

    expect(
      await screen.findByText('ليست لديك صلاحية لهذا الإجراء.'),
    ).toBeVisible()
    expect(screen.queryByLabelText('هدف الأسبوع')).toBeNull()
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(creates).toHaveLength(1)
  })

  it('offers only to finish when the week already has a plan (a reload after saving)', async () => {
    const { creates, completes } = mockApi({ saved: true })
    const user = userEvent.setup()
    const { router } = await renderWithRouter(
      <OnboardingPage step={3} planForm={planForm} />,
    )
    expect(
      await screen.findByText('خطة هذا الأسبوع محفوظة. أكمل للدخول إلى يومك.'),
    ).toBeVisible()
    expect(screen.queryByLabelText('هدف الأسبوع')).toBeNull()

    await tabTo(user, screen.getByRole('button', { name: 'متابعة' }))
    await user.keyboard('{Enter}')
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(completes).toHaveLength(1)
    expect(creates).toHaveLength(0)
  })

  it('shows the catalogue message with a retry when the plan lookup fails', async () => {
    mockApi()
    let fail = true
    server.use(
      http.get(url('/plans/get/:weekStart'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: null }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={3} planForm={planForm} />)
    expect(
      await screen.findByText('ليست لديك صلاحية لهذا الإجراء.'),
    ).toBeVisible()
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByLabelText('هدف الأسبوع')).toBeVisible()
  })

  it('shows the pending state while the user loads', async () => {
    mockApi()
    server.use(
      http.get(url('/me'), async () => {
        await delay('infinite')
        return HttpResponse.json({ data: located() })
      }),
    )
    await renderWithRouter(<OnboardingPage step={3} planForm={planForm} />)
    expect(await screen.findByText('جارٍ التنفيذ…')).toBeInTheDocument()
    expect(screen.queryByLabelText('هدف الأسبوع')).toBeNull()
  })

  it('shows the catalogue message with a retry when the user cannot load', async () => {
    mockApi()
    let fail = true
    server.use(
      http.get(url('/me'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: located() }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<OnboardingPage step={3} planForm={planForm} />)
    expect(
      await screen.findByText('ليست لديك صلاحية لهذا الإجراء.'),
    ).toBeVisible()
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByLabelText('هدف الأسبوع')).toBeVisible()
  })

  it('sends a user with no saved place back to step 2', async () => {
    mockApi({ me: meFixture() })
    const { router } = await renderWithRouter(
      <OnboardingPage step={3} planForm={planForm} />,
    )
    await waitFor(() =>
      expect(router.state.location.search).toEqual({ step: 2 }),
    )
  })

  it('goes back to step 2', async () => {
    mockApi()
    const user = userEvent.setup()
    const { router } = await renderWithRouter(
      <OnboardingPage step={3} planForm={planForm} />,
    )
    // Back moves onto the form's action row once the form loads: click that one, not the one it replaces.
    await screen.findByLabelText('هدف الأسبوع')
    await user.click(screen.getByRole('link', { name: 'رجوع' }))
    await waitFor(() =>
      expect(router.state.location).toMatchObject({
        pathname: '/onboarding',
        search: { step: 2 },
      }),
    )
  })
})
