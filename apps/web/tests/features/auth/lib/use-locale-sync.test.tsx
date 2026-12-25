import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getRequestHeader } from '@tanstack/react-start/server'
import { renderHook, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { authKeys, useLocaleSync } from '@/features/auth'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import { meFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { server } from '../../../mocks/server'

function renderSync(locale: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(authKeys.me, meFixture({ locale }))
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  renderHook(() => useLocaleSync(), { wrapper })
  return queryClient
}

describe('useLocaleSync', () => {
  useFetchAdapter()
  afterEach(() => {
    vi.mocked(getRequestHeader).mockReturnValue(undefined)
  })

  it('saves the language on screen when the account has another one', async () => {
    // Tests run the server branch of `getLocale`: the cookie arrives as the request header.
    vi.mocked(getRequestHeader).mockReturnValue('tis3a_locale=en')
    const bodies: unknown[] = []
    server.use(
      http.patch(`${apiUrl}/v1/me`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ data: meFixture({ locale: 'en' }) })
      }),
    )

    const queryClient = renderSync('ar')
    queryClient.setQueryData(authKeys.cities, [])

    await waitFor(() => expect(bodies).toEqual([{ locale: 'en' }]))
    await waitFor(() =>
      expect(queryClient.getQueryData(authKeys.me)).toMatchObject({
        locale: 'en',
      }),
    )
    // Cities named in the old language are asked for again.
    await waitFor(() =>
      expect(queryClient.getQueryState(authKeys.cities)?.isInvalidated).toBe(
        true,
      ),
    )
  })

  it('sends nothing when they already match', async () => {
    const patch = vi.fn(() => HttpResponse.json({ data: meFixture() }))
    server.use(http.patch(`${apiUrl}/v1/me`, patch))

    renderSync('ar')

    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(patch).not.toHaveBeenCalled()
  })
})
