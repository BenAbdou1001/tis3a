import { fireEvent, screen, within } from '@testing-library/react'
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
import { areasFixture } from '../../../mocks/fixtures/areas'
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
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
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
  return <InsightsPage search={search} onSearchChange={setSearch} />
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
    expect(await heading('المخطط مقابل الفعلي')).toBeVisible()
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

  it('shows the empty state for a period without data', async () => {
    mockApi(
      insightsFixture({
        focus: { minutes: 0, sessions: 0, activeDays: 0, averageMinutes: 0 },
        habits: [],
        observations: [],
      }),
    )
    await renderPage()
    expect(await screen.findByText('لا شيء مسجّل في هذه الفترة')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'العادات' })).toBeNull()
  })

  it('renders the stats, both columns of cards and the method', async () => {
    const requests = mockApi()
    await renderPage()
    for (const name of [
      'المخطط مقابل الفعلي',
      'متى تركّز',
      'التقدّم يومًا بيوم',
      'ملاحظات',
      'أين ذهب الوقت',
      'العادات',
    ]) {
      expect(await heading(name)).toBeVisible()
    }
    expect(requests).toEqual([{ from: '2026-12-14', to: '2026-12-20' }])
    const stats = screen.getByLabelText('نظرة عامة')
    expect(stats).toHaveTextContent('10 س')
    expect(stats).not.toHaveTextContent('مقارنة بالفترة السابقة')
    expect(screen.getByText('كيف تُحسب')).toBeVisible()
    expect(screen.getByText('في وقتها 4 · متأخرة 2')).toBeVisible()
  })

  it('compares with the previous period only when it is comparable', async () => {
    mockApi(
      insightsFixture({
        previous: {
          minutes: 520,
          sessions: 9,
          activeDays: 5,
          averageMinutes: 58,
        },
      }),
    )
    await renderPage()
    const stats = await screen.findByLabelText('نظرة عامة')
    expect(stats).toHaveTextContent('+1 س 20 د مقارنة بالفترة السابقة')
    expect(stats).toHaveTextContent('−1 مقارنة بالفترة السابقة')
  })

  it('gives every chart a text alternative', async () => {
    mockApi()
    await renderPage()
    expect(
      await screen.findByText('العمل 75٪، الدراسة 25٪'),
    ).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'التقدّم يومًا بيوم' })
    expect(within(table).getAllByRole('row')).toHaveLength(3)
    expect(screen.getByText('5 س، 4 جلسات، المتوسط 1 س 15 د')).toBeVisible()
    expect(screen.getByText('7 س 30 د من 7 س')).toBeVisible()
  })

  it('renders each observation sentence, and no card without any', async () => {
    mockApi()
    const { unmount } = await renderPage()
    expect(
      await screen.findByText('تركيزك الأقوى بين الفجر والظهر: 50٪ من وقتك'),
    ).toBeVisible()
    unmount()
    mockApi(insightsFixture({ observations: [] }))
    await renderPage()
    expect(await heading('العادات')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'ملاحظات' })).toBeNull()
  })

  it('asks for the period picked', async () => {
    const requests = mockApi()
    const user = userEvent.setup()
    await renderPage()
    await heading('العادات')
    await user.click(screen.getByRole('radio', { name: 'الأسبوع الماضي' }))
    await heading('العادات')
    expect(requests.at(-1)).toEqual({ from: '2026-12-07', to: '2026-12-13' })
  })

  it('prevents a custom range over 366 days', async () => {
    const requests = mockApi()
    await renderPage({ period: 'custom', from: '2026-12-01', to: '2026-12-20' })
    await heading('العادات')
    fireEvent.change(screen.getByLabelText('من'), {
      target: { value: '2025-01-01' },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'اختر مدة لا تتجاوز 366 يومًا.',
    )
    expect(screen.getByLabelText('من')).toHaveValue('2026-12-01')
    expect(requests.every((r) => r.from === '2026-12-01')).toBe(true)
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
