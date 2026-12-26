import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BLOCKS } from '@tis3a/contracts'
import type {
  AreaDto,
  MeSettingsUpdateRequest,
  PlanCreateRequest,
  PlanDto,
} from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlanWeekPage } from '@/features/plans'
import { addDays } from '@/shared/lib/week'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import type { PlanFormValues } from '@/shared/types'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { planFixture, weekFixture } from '../../../mocks/fixtures/plans'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const USER = meFixture().id
const GOAL = 'إنجاز أهم شيء في العمل'

const DRAFT: PlanFormValues = {
  goalText: GOAL,
  goalTaskIds: [],
  newGoalTasks: [],
  points: { 'draft-1': 5, 'draft-2': 4 },
  drafts: [
    { key: 'draft-1', name: 'العمل', swatch: 'violet' },
    { key: 'draft-2', name: 'الدراسة', swatch: 'slate' },
  ],
  scheduleMode: 'arrange',
}

/** Wednesday 23 December 2026, in a week from Monday; the plan saved is there at the next read, as on the server. */
function mockApi(areas: AreaDto[] = []) {
  const creates: PlanCreateRequest[] = []
  const saves: MeSettingsUpdateRequest[] = []
  let me = meFixture()
  me = { ...me, settings: { ...me.settings, timezone: 'Africa/Algiers' } }
  let plan: PlanDto | null = null
  server.use(
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: plan ? areasFixture() : areas }),
    ),
    http.get(url('/tasks/list'), () => HttpResponse.json({ data: [] })),
    http.get(url('/me'), () => HttpResponse.json({ data: me })),
    http.put(url('/me/settings'), async ({ request }) => {
      const body = (await request.json()) as MeSettingsUpdateRequest
      saves.push(body)
      me = {
        ...me,
        settings: {
          ...me.settings,
          weekStartDow: body.weekStartDow ?? me.settings.weekStartDow,
        },
      }
      return HttpResponse.json({ data: { ...me, refetch: [] } })
    }),
    http.get(url('/days/range'), ({ request }) =>
      HttpResponse.json({
        data: weekFixture(new URL(request.url).searchParams.get('from') ?? ''),
      }),
    ),
    http.get(url('/blocks/settings'), () =>
      HttpResponse.json({
        data: BLOCKS.map((block) => ({ block, type: 'focus' })),
      }),
    ),
    http.get(url('/plans/get/:weekStart'), ({ params }) =>
      HttpResponse.json({
        data: plan?.weekStart === params.weekStart ? plan : null,
      }),
    ),
    http.post(url('/plans/create'), async ({ request }) => {
      const body = (await request.json()) as PlanCreateRequest
      creates.push(body)
      plan = planFixture({ weekStart: body.weekStart })
      return HttpResponse.json({ data: plan }, { status: 201 })
    }),
  )
  return { creates, saves }
}

const habits = (guided: boolean) => <p>{guided ? 'ideas' : 'habits'}</p>
const week = () => useFirstWeekStore.getState().week
const start = (patch: Parameters<typeof update>[1]) => update(USER, patch)
const { update } = useFirstWeekStore.getState()
const next = () => screen.getByRole('button', { name: 'التالي' })
const says = (title: string) => screen.findByRole('heading', { name: title })

describe('PlanWeekPage', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    vi.stubGlobal('scrollBy', vi.fn())
    vi.stubGlobal('scrollTo', vi.fn())
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-23T10:00:00+01:00'),
    })
  })
  afterEach(() => {
    cleanup()
    restoreBrowserGlobals()
    vi.useRealTimers()
    useFirstWeekStore.getState().reset()
  })

  it('leads someone who never planned, one part of the page at a time', async () => {
    const user = userEvent.setup()
    mockApi()
    await renderWithRouter(<PlanWeekPage habits={habits} />)

    await says('اختر ما يأخذ وقتك')
    expect(next()).toHaveAttribute('aria-disabled', 'true')
    expect(screen.queryByRole('group', { name: /نقاط/ })).toBeNull()
    expect(screen.queryByLabelText(/هذا الأسبوع ناجحًا/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'العمل' }))
    await user.click(next())

    await says('أعطِ الأهم نقاطًا أكثر')
    const points = screen.getByRole('group', { name: 'نقاط العمل' })
    for (let i = 0; i < 8; i += 1) {
      await user.click(within(points).getByRole('button', { name: 'زيادة' }))
    }
    await user.click(next())
    // One point is still to give.
    await says('أعطِ الأهم نقاطًا أكثر')
    await user.click(within(points).getByRole('button', { name: 'زيادة' }))
    await user.click(next())

    await says('اكتب هدفًا واحدًا')
    expect(next()).toHaveAttribute('aria-disabled', 'true')
    await user.click(screen.getByRole('button', { name: GOAL }))
    expect(screen.getByLabelText(/هذا الأسبوع ناجحًا/)).toHaveValue(GOAL)
    expect(screen.queryByText('هكذا يصير أسبوعك')).toBeNull()
    await user.click(next())

    await says('اترك وقتًا للراحة')
    expect(screen.getByText('هكذا يصير أسبوعك')).toBeInTheDocument()
    expect(screen.queryByText('ideas')).toBeNull()
    await user.click(next())

    await says('أضف عادة صغيرة')
    expect(screen.getByText('ideas')).toBeInTheDocument()
    await user.click(next())
    await says('أسبوعك جاهز، وأنت من رتّبه')
    expect(screen.getByRole('button', { name: 'بدء الأسبوع' })).toBeEnabled()
  })

  it('goes on where the user left, with all they entered', async () => {
    mockApi()
    start({ step: 4, values: DRAFT })
    await renderWithRouter(<PlanWeekPage habits={habits} />)
    await says('اترك وقتًا للراحة')
    expect(screen.getByLabelText(/هذا الأسبوع ناجحًا/)).toHaveValue(GOAL)
    expect(week().values).toEqual(DRAFT)
  })

  it('goes to Today when left for later, and keeps the step', async () => {
    const user = userEvent.setup()
    mockApi()
    start({ step: 3, values: DRAFT })
    const { router } = await renderWithRouter(<PlanWeekPage habits={habits} />)
    await user.click(await screen.findByRole('button', { name: 'أكمل لاحقًا' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(week()).toMatchObject({ step: 3, values: DRAFT, today: 'home' })
  })

  it('saves the plan and ends on Today, at the first session', async () => {
    const user = userEvent.setup()
    const { creates } = mockApi()
    start({ step: 6, values: DRAFT })
    const { router } = await renderWithRouter(<PlanWeekPage habits={habits} />)
    await user.click(await screen.findByRole('button', { name: 'بدء الأسبوع' }))
    await waitFor(() => expect(week().today).toBe('session'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    // Not Week, where the page of a planned week goes.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(router.state.location.pathname).toBe('/today')
    expect(week()).toMatchObject({ step: null, from: null, values: null })
    expect(creates).toEqual([
      expect.objectContaining({ weekStart: '2026-12-21', goalText: GOAL }),
    ])
    // The first morning is the day after the first one planned.
    expect(week().morning).toBe(addDays(week().evening ?? '', 1))
  })

  it('plans the next week for someone who joined after Isha on the last day', async () => {
    const user = userEvent.setup()
    vi.setSystemTime(new Date('2026-12-27T21:00:00+01:00'))
    const { creates } = mockApi()
    start({ step: 6, values: DRAFT, from: '2026-12-28' })
    await renderWithRouter(<PlanWeekPage habits={habits} />)
    await user.click(await screen.findByRole('button', { name: 'بدء الأسبوع' }))
    await waitFor(() => expect(week().today).toBe('rest'))
    // Tonight is no day of the plan: the first close to lead is tomorrow's, and so is the first morning.
    expect(week()).toMatchObject({
      evening: '2026-12-28',
      morning: '2026-12-28',
      weekGuide: 'all',
    })
    expect(creates[0]?.weekStart).toBe('2026-12-28')
  })

  it('changes the day weeks start on and keeps the form', async () => {
    const user = userEvent.setup()
    Element.prototype.scrollIntoView = () => {}
    const { saves } = mockApi()
    start({ step: 4, values: DRAFT })
    await renderWithRouter(<PlanWeekPage habits={habits} />)
    const select = await screen.findByRole('combobox', {
      name: 'يبدأ أسبوعك يوم',
    })
    // By keyboard: jsdom has no pointer capture, which Radix asks for on a press.
    act(() => select.focus())
    await user.keyboard('{Enter}')
    await user.click(await screen.findByRole('option', { name: 'الأربعاء' }))
    expect(await screen.findByText('23 – 29 ديسمبر')).toBeInTheDocument()
    expect(saves).toEqual([{ weekStartDow: 2 }])
    expect(await screen.findByLabelText(/هذا الأسبوع ناجحًا/)).toHaveValue(GOAL)
  })

  it('leaves the page as it is for someone with areas', async () => {
    mockApi(areasFixture())
    await renderWithRouter(<PlanWeekPage habits={habits} />)
    expect(await screen.findByText('habits')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'أكمل لاحقًا' })).toBeNull()
    expect(screen.getByText('هكذا يصير أسبوعك')).toBeInTheDocument()
  })
})
