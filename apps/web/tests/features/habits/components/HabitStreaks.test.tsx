import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { HabitDto, HabitHistoryDayDto } from '@tis3a/contracts'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HabitStreaks } from '@/features/habits'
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

const record = {
  habitId: habitFixture().id,
  daysOnRecord: 20,
  done: 4,
  late: 1,
  ratePct: 20,
}
const open = (from = '2026-11-21') =>
  renderWithRouter(
    <HabitStreaks range={{ from, to: '2026-12-20' }} records={[record]} />,
  )

describe('HabitStreaks', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the running streak, the rest day and the figures of the period', async () => {
    mockApi(habitFixture())
    await open()
    const panel = await screen.findByRole('tabpanel')
    expect(await within(panel).findByText('يومان متتاليان')).toBeVisible()
    expect(
      within(panel).getByText('يوم الراحة ما زال متاحًا هذا الأسبوع.'),
    ).toBeVisible()
    const facts = [
      ['أفضل سلسلة', '5 أيام'],
      ['أنجزتها', '4 من 20 يومًا'],
      ['في وقتها', '3 أيام'],
      ['متأخرة', 'يوم واحد'],
    ]
    for (const [label, value] of facts) {
      expect(within(panel).getByText(label!).nextSibling).toHaveTextContent(
        value!,
      )
    }
  })

  it('says when the rest day of the week is used, and when a streak starts again', async () => {
    mockApi(
      habitFixture({
        streak: {
          ...habitFixture().streak,
          current: 0,
          restDayUsedThisWeek: true,
        },
      }),
    )
    await open()
    expect(
      await screen.findByText('استُخدم يوم الراحة هذا الأسبوع.'),
    ).toBeVisible()
    expect(screen.getByText('تبدأ من جديد اليوم')).toBeVisible()
  })

  it('maps the days of the period, shaded by the streak at that date', async () => {
    mockApi(habitFixture())
    const { container } = await open()
    await screen.findByText('أيام منجزة 4، منها متأخرة 1، وأيام راحة 1.')
    const cells = container.ownerDocument.querySelectorAll('[data-level]')
    // 21 November to 20 December: 1 December is cell 10.
    expect(cells).toHaveLength(30)
    const level = (index: number) => cells[index]?.getAttribute('data-level')
    expect([9, 10, 11, 28, 29].map(level)).toEqual(['0', '2', '4', '1', '1'])
    expect(cells[12]?.hasAttribute('data-forgiven')).toBe(true)
    expect(cells[10]).toHaveTextContent('1')
  })

  it('draws no empty map for a period before the history', async () => {
    mockApi(habitFixture())
    await renderWithRouter(
      <HabitStreaks
        range={{ from: '2025-11-01', to: '2025-11-20' }}
        records={[{ ...record, daysOnRecord: 0, done: 0, late: 0 }]}
      />,
    )
    expect(await screen.findByText('لا سجلّ بعد')).toBeVisible()
    await waitFor(() =>
      expect(screen.queryByText('الاثنين')).not.toBeInTheDocument(),
    )
  })

  it('names the months, not the days, over a longer period', async () => {
    mockApi(habitFixture())
    await open('2026-10-01')
    expect(await screen.findByText('أكتوبر')).toBeInTheDocument()
    expect(screen.queryByText('17')).toBeNull()
  })

  it('shows the slipping nudge only when the habit slips, with its editor', async () => {
    const user = userEvent.setup()
    mockApi(habitFixture({ slipping: true }))
    await open()
    const note = await screen.findByRole('note')
    expect(note).toHaveTextContent('تتأخر عن 06:30. حافظ على الوقت أو غيّره.')
    await user.click(within(note).getByRole('button', { name: 'غيّر الوقت' }))
    expect(
      await screen.findByRole('dialog', { name: 'وقت قراءة القرآن' }),
    ).toBeVisible()
  })

  it('switches between the habits, one map at a time', async () => {
    const user = userEvent.setup()
    mockApi(habitFixture(), someDone, () =>
      HttpResponse.json({
        data: [
          habitFixture(),
          habitFixture({
            id: 'sport',
            name: 'رياضة',
            streak: { ...habitFixture().streak, current: 12 },
          }),
        ],
      }),
    )
    await open()
    expect(await screen.findByText('يومان متتاليان')).toBeVisible()
    await user.click(screen.getByRole('tab', { name: /رياضة/ }))
    expect(await screen.findByText('12 يومًا متتالية')).toBeVisible()
    expect(screen.queryByText('يومان متتاليان')).toBeNull()
    expect(screen.queryByRole('note')).toBeNull()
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
    const { container } = await open()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('لم نعثر على هذه العادة.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    await waitFor(() =>
      expect(
        container.ownerDocument.querySelectorAll('[data-level]'),
      ).toHaveLength(30),
    )
  })

  it('offers to add the first habit, and another one beside the tabs', async () => {
    const user = userEvent.setup()
    mockApi(habitFixture(), someDone, () => HttpResponse.json({ data: [] }))
    const { unmount } = await open()
    expect(await screen.findByText('أضف عادة لترى سلسلتها هنا.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'إضافة عادة' }))
    expect(
      await screen.findByRole('dialog', { name: 'عادة جديدة' }),
    ).toBeVisible()
    unmount()
    mockApi(habitFixture())
    await open()
    expect(
      await screen.findByRole('button', { name: 'إضافة عادة' }),
    ).toBeVisible()
  })
})
