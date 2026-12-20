import { QueryClient } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { prefetchInsights } from '@/features/insights'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

describe('prefetchInsights', () => {
  useFetchAdapter()

  it('never throws when today fails, so the page shows its own error', async () => {
    server.use(
      http.get(`${apiUrl}/v1/me`, () =>
        HttpResponse.json({ data: meFixture() }),
      ),
      http.get(`${apiUrl}/v1/today`, () =>
        HttpResponse.json(errorFixture('users', 'settingsIncomplete'), {
          status: 422,
        }),
      ),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    await expect(prefetchInsights(queryClient, {})).resolves.toBeUndefined()
    expect(queryClient.getQueryState(['today'])?.status).toBe('error')
  })
})
