import { QueryClient } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeKeys, prefetchClosePreview } from '@/features/close'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import { closePreviewFixture } from '../../../mocks/fixtures/closes'
import { todayFixture } from '../../../mocks/fixtures/today'
import { apiUrl } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

const today = todayFixture()
const isha = Date.parse(
  today.prayers.find(({ name }) => name === 'isha')?.at ?? '',
)

describe('prefetchClosePreview', () => {
  useFetchAdapter()
  const asked = vi.fn()

  beforeEach(() => {
    asked.mockClear()
    server.use(
      http.get(`${apiUrl}/v1/closes/preview/:date`, ({ params }) => {
        asked(params.date)
        return HttpResponse.json({ data: closePreviewFixture() })
      }),
    )
  })
  afterEach(() => server.resetHandlers())

  it.each([
    ['asks for yesterday before Isha', isha - 1, '2026-06-17'],
    ['asks for today from Isha on', isha, '2026-06-18'],
  ])('%s', async (_name, now, date) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(closeKeys.today, {
      ...today,
      serverNow: new Date(now).toISOString(),
    })
    await prefetchClosePreview(queryClient)
    expect(asked.mock.calls).toEqual([[date]])
  })
})
