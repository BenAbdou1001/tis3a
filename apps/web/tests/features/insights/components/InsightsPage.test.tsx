import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { InsightsDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { InsightsPage } from '@/features/insights'
import type { InsightsSearch } from '@/features/insights'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { HABIT_ID, insightsFixture } from '../../../mocks/fixtures/insights'
import { todayFixture } from '../../../mocks/fixtures/today'
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

function mockApi(insights: InsightsDto | (() => Response) = insightsFixture()) {
  const requests: { from: string | null; to: string | null }[] = []
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/today'), () =>
      HttpResponse.json({ data: todayFixture({ date: '2026-12-20' }) }),
    ),
    http.get(url('/habits/list'), () =>
      HttpResponse.json({ data: [habitFixture({ id: HABIT_ID })] }),
    ),
    http.get(url('/insights/get'), ({ request }) => {
      const params = new URL(request.url).searchParams
      requests.push({ from: params.get('from'), to: params.get('to') })
      return typeof insights === 'function'
        ? insights()
        : HttpResponse.json({ data: insights })
    }),
  )
  return requests
}

function Page({ initial = {} }: { initial?: InsightsSearch }) {
  const [search, setSearch] = useState(initial)
  return (
    <InsightsPage
      search={search}
      onSearchChange={setSearch}
      habits={(range, records) => (
        <p>{`habits ${range.from} ${range.to} ${records?.length ?? '-'}`}</p>
      )}
    />
  )
}

const renderPage = (initial?: InsightsSearch) =>
  renderWithRouter(<Page initial={initial} />)

const heading = (name: string) => screen.findByRole('heading', { name })

describe('InsightsPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the pending state while the figures load', async () => {
    mockApi(() => new Promise<Response>(() => {}) as never)
    await renderPage()
    expect(await screen.findByLabelText('جارٍ التنفيذ…')).toBeVisible()
  })

  it('shows the catalogue error with a retry, and retries', async () => {
    let fail = true
    mockApi(() =>
      fail
        ? HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 })
        : HttpResponse.json({ data: insightsFixture() }),
    )
    const user = userEvent.setup()
    await renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر إكمال العملية. حاول مرة أخرى.',
    )
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await heading('كل مجال وخطّته')).toBeVisible()
  })

  it('shows the missing-location message when today needs a location', async () => {
    mockApi()
    server.use(
      http.get(url('/today'), () =>
        HttpResponse.json(errorFixture('users', 'settingsIncomplete'), {
          status: 422,
        }),
      ),
    )
    await renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'أضف موقعك في الإعدادات لتظهر أوقات الصلاة.',
    )
  })

  it('shows the empty state for a period without a session, and still the habits', async () => {
    mockApi(
      insightsFixture({
        focus: {
          minutes: 0,
          sessions: 0,
          activeDays: 0,
          averageMinutes: 0,
          longestMinutes: 0,
        },
      }),
    )
    await renderPage()
    expect(
      await screen.findByText('لا جلسات تركيز في هذه الفترة'),
    ).toBeVisible()
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.getByText('habits 2026-11-21 2026-12-20 1')).toBeVisible()
  })

  it('opens on the total, with every area against its plan', async () => {
    const requests = mockApi()
    await renderPage()
    expect(await heading('آخر 30 يومًا')).toBeVisible()
    expect(requests).toEqual([{ from: '2026-11-21', to: '2026-12-20' }])
    expect(screen.getByText('21 نوفمبر – 20 ديسمبر')).toBeVisible()
    expect(screen.getByText('من 7 س')).toBeVisible()
    expect(screen.getByText('خارج الخطة')).toBeVisible()
    expect(screen.getByText('5 من 30 يومًا')).toBeVisible()
  })

  it('opens each card with the story behind it', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('tab', { name: /^العمل/ }))
    expect(await heading('أين ذهب وقته')).toBeVisible()
    expect(screen.getByText('التقرير الشهري')).toBeVisible()
    // 450 minutes, 300 of them on tasks.
    expect(screen.getByText('بقية الوقت')).toBeVisible()
    expect(screen.getByText('2 س 30 د')).toBeVisible()

    await user.click(screen.getByRole('tab', { name: /أفضل أوقاتك/ }))
    expect(await heading('وقتك بعد كل صلاة')).toBeVisible()
    expect(screen.getByText('لم تعمل فيه')).toBeVisible()
    expect(screen.queryByText('قبل الفجر')).toBeNull()

    await user.click(screen.getByRole('tab', { name: /أفضل يوم/ }))
    expect(await heading('أيام قريبة منه')).toBeVisible()
    expect(screen.getByText('يوم طويل.')).toBeVisible()
    expect(screen.getByText('قراءة القرآن')).toBeVisible()

    await user.click(screen.getByRole('tab', { name: /هدف تحقّق/ }))
    expect(await heading('أهداف أسابيعك الأخرى')).toBeVisible()
    expect(screen.getByText('تحقّق جزء منه')).toBeVisible()
  })

  it('puts any area on the card, with its days when it has no task', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('tab', { name: /^العمل/ }))
    await user.click(await screen.findByRole('button', { name: 'الدراسة' }))
    const panel = screen.getByRole('tabpanel')
    expect(
      within(panel).getByRole('heading', { name: 'الدراسة' }),
    ).toBeVisible()
    expect(within(panel).getByText('الخميس 10 ديسمبر')).toBeVisible()
    expect(screen.getByRole('tab', { name: /^الدراسة/ })).toBeVisible()
  })

  it('invites to write a line when the best day has no note', async () => {
    const [day] = insightsFixture().days
    mockApi(insightsFixture({ days: day ? [{ ...day, note: null }] : [] }))
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('tab', { name: /أفضل يوم/ }))
    expect(
      await screen.findByText('اكتب سطرًا في آخر يومك ليظهر هنا.'),
    ).toBeVisible()
  })

  it('asks for the period picked, for the habits too', async () => {
    const requests = mockApi()
    const user = userEvent.setup()
    await renderPage()
    await user.click(await screen.findByRole('radio', { name: '3 أشهر' }))
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({ from: '2026-10-01', to: '2026-12-20' }),
    )
    expect(
      await screen.findByText(/^habits 2026-10-01 2026-12-20/),
    ).toBeInTheDocument()
  })

  it('shows a custom period only once it is confirmed', async () => {
    const requests = mockApi()
    const user = userEvent.setup()
    await renderPage()
    await heading('آخر 30 يومًا')
    await user.click(screen.getByRole('radio', { name: 'مخصّص' }))
    await user.click(
      await screen.findByRole('button', { name: 'الخميس، 3 ديسمبر 2026' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'الأربعاء، 9 ديسمبر 2026' }),
    )
    expect(requests).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'عرض الفترة' }))
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({ from: '2026-12-03', to: '2026-12-09' }),
    )
    // The dates are the way back to the calendar.
    await user.click(
      await screen.findByRole('button', { name: /تغيير الفترة$/ }),
    )
    await user.click(screen.getByRole('button', { name: 'الشهر الماضي' }))
    await user.click(screen.getByRole('button', { name: 'عرض الفترة' }))
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({ from: '2026-11-01', to: '2026-11-30' }),
    )
  })

  it('never asks for a range over 366 days from the URL', async () => {
    const requests = mockApi()
    await renderPage({ period: 'custom', from: '2025-01-01', to: '2026-12-20' })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'اختر مدة لا تتجاوز 366 يومًا.',
    )
    expect(requests).toEqual([])
  })
})
