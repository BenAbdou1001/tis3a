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
      http.get(`${apiUrl}/v1/closes/preview/:date`, () => {
        asked()
        return HttpResponse.json({ data: closePreviewFixture() })
      }),
    )
  })
  afterEach(() => server.resetHandlers())

  it.each([
    ['never asks before Isha: the API would refuse', isha - 1, 0],
    ['asks from Isha on', isha, 1],
  ])('%s', async (_name, now, times) => {
    const queryClient = new QueryClient()
    queryClient.setQueryData(closeKeys.today, {
      ...today,
      serverNow: new Date(now).toISOString(),
    })
    await prefetchClosePreview(queryClient)
    expect(asked).toHaveBeenCalledTimes(times)
  })
})
