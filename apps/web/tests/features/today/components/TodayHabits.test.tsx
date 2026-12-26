import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { HabitDto, HabitStatus } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HabitsCard } from '@/features/habits'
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
      notes={() => null}
      finishQuestion={null}
      habits={(habits) => <HabitsCard habits={habits} />}
      evening={() => null}
      morning={() => null}
      weekShare={() => null}
    />,
  )
  await screen.findByRole('heading', { name: 'العادات' })
  return calls
}

const habitsCard = () =>
  screen.getByRole('heading', { name: 'العادات' }).closest('section')!

describe('Today habits', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  it('says when it is habit time, and checks it from the card', async () => {
    const user = userEvent.setup()
    const calls = await renderAt('15:10', 'now')
    const card = habitsCard()
    expect(within(card).getByText('الآن · حتى 15:30')).toBeVisible()
    await user.click(
      within(card).getByRole('checkbox', { name: 'رياضة في 15:00' }),
    )
    expect(await within(card).findByText('أُنجزت')).toBeVisible()
    expect(calls).toEqual(['check'])
  })

  it('shows the missed-its-time line past the window and records a check as late', async () => {
    const user = userEvent.setup()
    const calls = await renderAt('16:00', 'missed')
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
