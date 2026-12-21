import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { HabitDto, HabitStatus } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HabitCheck, HabitDoneButton, HabitsCard } from '@/features/habits'
import { TodayPage } from '@/features/today'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { todayFixture } from '../../../mocks/fixtures/today'
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

/** 18 June 2026 at `time` in Algiers (UTC+1). */
const at = (time: string) => new Date(`2026-06-18T${time}:00+01:00`)

/** "رياضة" at 15:00–15:30, inside after Dhuhr (13:35–15:50). */
const sport = (status: HabitStatus): HabitDto =>
  habitFixture({
    id: 'sport',
    name: 'رياضة',
    swatch: 'teal',
    block: 'after_dhuhr',
    window: {
      block: 'after_dhuhr',
      start: '15:00',
      end: '15:30',
      moved: false,
    },
    status,
  })

/** The server's state of the habit: a check records it, an undo clears it. */
function mockApi(initial: HabitStatus) {
  let status = initial
  const calls: string[] = []
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/plans/get/:weekStart'), () =>
      HttpResponse.json({ data: null }),
    ),
    http.get(url('/today'), () =>
      HttpResponse.json({ data: todayFixture({ habits: [sport(status)] }) }),
    ),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.get(url('/tasks/list'), () => HttpResponse.json({ data: [] })),
    http.post(url('/habits/check/:id'), () => {
      calls.push('check')
      status = status === 'missed' ? 'late' : 'done'
      return HttpResponse.json({ data: sport(status) })
    }),
  )
  return calls
}

async function renderAt(time: string, status: HabitStatus) {
  vi.useFakeTimers({ toFake: ['Date'], now: at(time) })
  const calls = mockApi(status)
  await renderWithRouter(
    <TodayPage
      logWork={() => null}
      session={() => null}
      blockType={() => null}
      editTask={() => null}
      finishQuestion={null}
      habits={(habits) => <HabitsCard habits={habits} />}
      habitCheck={(habit) => <HabitCheck habit={habit} />}
      habitDone={(habit) => <HabitDoneButton habit={habit} />}
      evening={() => null}
    />,
  )
  const panel = await screen.findByRole('region', { name: 'التركيز الآن' })
  return { calls, panel }
}

const habitsCard = () =>
  screen.getByRole('heading', { name: 'العادات' }).closest('section')!

describe('Today habits', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
    // "Focus instead" is kept for the tab's session.
    window.sessionStorage.clear()
  })

  it('puts the habit slice at its time inside its block, with the same check', async () => {
    await renderAt('14:20', 'upcoming')
    const agenda = screen
      .getByRole('heading', { name: 'بقية يومك' })
      .closest('section')!
    expect(within(agenda).getByText('رياضة · عادة · 30 د')).toBeVisible()
    expect(
      within(agenda).getByRole('checkbox', { name: 'رياضة في 15:00' }),
    ).not.toBeChecked()
    expect(
      within(habitsCard()).getByRole('checkbox', { name: 'رياضة في 15:00' }),
    ).not.toBeChecked()
  })

  it('shows habit time on the panel and checks it with «تمّت»', async () => {
    const user = userEvent.setup()
    const { calls, panel } = await renderAt('15:10', 'now')
    expect(panel.dataset.state).toBe('habit')
    expect(within(panel).getByText('وقت العادة')).toBeVisible()
    expect(within(panel).getByText('رياضة حتى 15:30')).toBeVisible()
    await user.click(within(panel).getByRole('button', { name: 'أُنجزت' }))
    await waitFor(() => expect(panel.dataset.state).not.toBe('habit'))
    expect(calls).toEqual(['check'])
    expect(within(habitsCard()).getByText('أُنجزت')).toBeVisible()
  })

  it('keeps the habit unchecked after «ركّز بدلًا من ذلك» and does not bring it back in that window', async () => {
    const user = userEvent.setup()
    const { calls, panel } = await renderAt('15:10', 'now')
    await user.click(
      within(panel).getByRole('button', { name: 'التركيز بدلًا من الراحة' }),
    )
    expect(panel.dataset.state).not.toBe('habit')
    expect(calls).toEqual([])
    expect(
      within(habitsCard()).getByRole('checkbox', { name: 'رياضة في 15:00' }),
    ).not.toBeChecked()
    // A new visit of Today in the same window: the habit stays set aside.
    document.body.innerHTML = ''
    const again = await renderAt('15:20', 'now')
    expect(again.panel.dataset.state).not.toBe('habit')
  })

  it('shows the missed-its-time line past the window and records a check as late', async () => {
    const user = userEvent.setup()
    const { calls } = await renderAt('16:00', 'missed')
    const card = habitsCard()
    expect(
      within(card).getByText('فات وقتها 15:00 · أنجزها اليوم'),
    ).toBeVisible()
    await user.click(
      within(card).getByRole('checkbox', { name: 'رياضة في 15:00' }),
    )
    expect(await within(card).findByText('أُنجزت متأخرة')).toBeVisible()
    expect(calls).toEqual(['check'])
  })
})
