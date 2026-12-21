import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { HabitDto, HabitHistoryDayDto } from '@tis3a/contracts'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HabitSheet, HabitsCard } from '@/features/habits'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { todayFixture } from '../../../mocks/fixtures/today'
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const ID = habitFixture().id

/** 365 days ending Sunday 20 December 2026 (the fixture's week runs 14–20 December), all missed but `days`. */
function history(
  days: Record<string, Partial<HabitHistoryDayDto>> = {},
): HabitHistoryDayDto[] {
  const end = Date.parse('2026-12-20T00:00:00Z')
  return Array.from({ length: 365 }, (_, i) => {
    const date = new Date(end - (364 - i) * 86_400_000)
      .toISOString()
      .slice(0, 10)
    return {
      date,
      done: false,
      late: false,
      streakAtDate: 0,
      forgiven: false,
      ...days[date],
    }
  })
}

const someDone = () =>
  history({
    '2026-12-01': { done: true, streakAtDate: 7 },
    '2026-12-02': { done: true, streakAtDate: 21 },
    '2026-12-03': { forgiven: true, streakAtDate: 21 },
    '2026-12-19': { done: true, streakAtDate: 1 },
    '2026-12-20': { done: true, late: true, streakAtDate: 2 },
  })

function mockApi(
  habit: HabitDto,
  days: () => HabitHistoryDayDto[] | 'error' = someDone,
  list: () => Response = () => HttpResponse.json({ data: [habit] }),
) {
  server.use(
    http.get(url('/habits/list'), list),
    http.get(url('/habits/history/:id'), async () => {
      await delay(50)
      const answer = days()
      return answer === 'error'
        ? HttpResponse.json(errorFixture('habits', 'notFound'), { status: 404 })
        : HttpResponse.json({ data: answer })
    }),
    http.get(url('/today'), () => HttpResponse.json({ data: todayFixture() })),
  )
}

const open = () =>
  renderWithRouter(<HabitSheet habitId={ID} onClose={() => undefined} />)

describe('HabitSheet', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows pending, then the streaks, the rest-day line and this week', async () => {
    mockApi(habitFixture())
    await open()
    const dialog = await screen.findByRole('dialog', { name: 'قراءة القرآن' })
    expect(within(dialog).getByLabelText('جارٍ التنفيذ…')).toBeInTheDocument()
    expect(await within(dialog).findByText('أفضل سلسلة')).toBeVisible()
    expect(within(dialog).getByText('يومان')).toBeVisible()
    expect(within(dialog).getByText('5 أيام')).toBeVisible()
    expect(within(dialog).getByText('80%')).toBeVisible()
    expect(within(dialog).getByText('يوم راحة متاح')).toBeVisible()
    expect(
      within(
        within(dialog).getByRole('list', { name: 'هذا الأسبوع' }),
      ).getAllByRole('listitem'),
    ).toHaveLength(7)
  })

  it('says when the rest day of the week is used', async () => {
    mockApi(
      habitFixture({
        streak: { ...habitFixture().streak, restDayUsedThisWeek: true },
      }),
    )
    await open()
    expect(
      await screen.findByText('استُخدم يوم الراحة هذا الأسبوع'),
    ).toBeVisible()
  })

  it('shades each day by its streak at that date, leaves misses empty and outlines rest days', async () => {
    mockApi(habitFixture())
    const { container } = await open()
    await screen.findByText('أفضل سلسلة')
    const cells = container.ownerDocument.querySelectorAll('[data-level]')
    // The lone oldest day (21 December 2025) is left out: 52 full weeks.
    expect(cells).toHaveLength(364)
    const level = (index: number) => cells[index]?.getAttribute('data-level')
    // 1 Dec is 19 days before 20 Dec (cell 344); 2 Dec cell 345; 3 Dec cell 346.
    expect(level(344)).toBe('2')
    expect(level(345)).toBe('4')
    expect(cells[346]?.hasAttribute('data-forgiven')).toBe(true)
    expect(level(362)).toBe('1')
    expect(level(363)).toBe('1')
    expect(level(343)).toBe('0')
    expect(
      screen.getByText(
        'آخر 365 يومًا: أيام منجزة 4، منها متأخرة 1، وأيام راحة 1. أفضل سلسلة 5 أيام.',
      ),
    ).toBeInTheDocument()
  })

  it('hides the on-time line while no day of the last 7 is done', async () => {
    mockApi(habitFixture(), () =>
      history({ '2026-12-13': { done: true, streakAtDate: 1 } }),
    )
    await open()
    await screen.findByText('أفضل سلسلة')
    expect(screen.queryByText(/^في الوقت/)).toBeNull()
  })

  it('shows the on-time line from one day done 6 days back', async () => {
    mockApi(habitFixture(), () =>
      history({ '2026-12-14': { done: true, streakAtDate: 1 } }),
    )
    await open()
    expect(await screen.findByText('في الوقت 1 من آخر يوم')).toBeVisible()
  })

  it('counts on time over the days done in the last 7', async () => {
    mockApi(habitFixture())
    await open()
    expect(await screen.findByText('في الوقت 1 من آخر يومين')).toBeVisible()
  })

  it('shows the slipping nudge only when the habit slips, with Edit', async () => {
    const user = userEvent.setup()
    mockApi(habitFixture({ slipping: true }))
    await open()
    const note = await screen.findByRole('note')
    expect(note).toHaveTextContent(
      'قراءة القرآن تتأخر عن 06:30. حافظ على الوقت أو غيّره من الإعدادات.',
    )
    await user.click(within(note).getByRole('button', { name: 'تعديل' }))
    expect(
      await screen.findByRole('dialog', { name: 'وقت قراءة القرآن' }),
    ).toBeVisible()
  })

  it('shows no nudge while the habit keeps its time', async () => {
    mockApi(habitFixture({ slipping: false }))
    await open()
    await screen.findByText('أفضل سلسلة')
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('opens the editor from Edit while the habit keeps its time', async () => {
    const user = userEvent.setup()
    mockApi(habitFixture({ slipping: false }))
    await open()
    await user.click(await screen.findByRole('button', { name: 'تعديل' }))
    expect(
      await screen.findByRole('dialog', { name: 'وقت قراءة القرآن' }),
    ).toBeVisible()
  })

  it('says the habit is not found when the list no longer has it', async () => {
    mockApi(habitFixture({ id: 'another' }))
    await open()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('لم نعثر على هذه العادة.')
    expect(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    ).toBeVisible()
  })

  it('shows the catalogue message and retries when the list fails', async () => {
    const user = userEvent.setup()
    let fail = true
    mockApi(habitFixture(), someDone, () =>
      fail
        ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
        : HttpResponse.json({ data: [habitFixture()] }),
    )
    await open()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذّر تحميل سجلّ العادة.')
    expect(alert).toHaveTextContent('ليست لديك صلاحية لهذا الإجراء.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await screen.findByText('أفضل سلسلة')).toBeVisible()
  })

  it('shows the catalogue message and retries when the history fails', async () => {
    const user = userEvent.setup()
    let fail = true
    mockApi(habitFixture(), () => (fail ? 'error' : someDone()))
    await open()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذّر تحميل سجلّ العادة.')
    expect(alert).toHaveTextContent('لم نعثر على هذه العادة.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await screen.findByText('أفضل سلسلة')).toBeVisible()
  })

  it('shows the empty state before the first check-off', async () => {
    mockApi(habitFixture(), () => history())
    await open()
    expect(
      await screen.findByText(
        'لا سجلّ لهذه العادة بعد. أول إنجاز يبدأ السلسلة.',
      ),
    ).toBeVisible()
  })

  it('opens from a habit row of the Today card', async () => {
    const user = userEvent.setup()
    mockApi(habitFixture())
    await renderWithRouter(
      <HabitsCard
        habits={[
          {
            id: ID,
            name: 'قراءة القرآن',
            swatch: 'forest',
            start: 390,
            end: 420,
            status: 'upcoming',
          },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: /قراءة القرآن/ }))
    await waitFor(() =>
      expect(
        screen.getByRole('dialog', { name: 'قراءة القرآن' }),
      ).toBeVisible(),
    )
  })
})
