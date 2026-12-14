// @vitest-environment node
import { isRedirect } from '@tanstack/react-router'
import {
  appendResponseHeader,
  getRequestHeader,
} from '@tanstack/react-start/server'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/shared/lib/api-client'
import { ApiError } from '@/shared/types'
import { apiUrl } from '../../mocks/handlers'
import { server } from '../../mocks/server'

describe('apiClient', () => {
  it('uses the configured base URL', async () => {
    server.use(
      http.get(`${apiUrl}/v1/ping`, () => HttpResponse.json({ ok: true })),
    )
    const response = await apiClient.get('/v1/ping')

    expect(response.status).toBe(200)
  })

  it('turns an error response into an ApiError carrying status and message', async () => {
    server.use(
      http.get(`${apiUrl}/v1/missing`, () =>
        HttpResponse.json({ message: 'Not found' }, { status: 404 }),
      ),
    )

    await expect(apiClient.get('/v1/missing')).rejects.toMatchObject({
      status: 404,
      message: 'Not found',
    })
    await expect(apiClient.get('/v1/missing')).rejects.toBeInstanceOf(ApiError)
  })

  it('keeps module, statusCodeKey and metadata of the error envelope', async () => {
    server.use(
      http.get(`${apiUrl}/v1/plans`, () =>
        HttpResponse.json(
          {
            statusCode: 51802,
            statusCodeKey: 'pointsNotNine',
            module: 'plans',
            message: 'Points must total exactly 9',
            metadata: { requestId: 'r1' },
          },
          { status: 422 },
        ),
      ),
    )

    await expect(apiClient.get('/v1/plans')).rejects.toMatchObject({
      status: 422,
      module: 'plans',
      statusCodeKey: 'pointsNotNine',
      metadata: { requestId: 'r1' },
    })
  })
})

describe('apiClient CSRF', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each(['post', 'put', 'patch', 'delete'] as const)(
    'sends x-csrf-token on %s',
    async (method) => {
      vi.stubGlobal('document', { cookie: 'a=1; tis3a_csrf=tok123' })
      let sent: string | null = null
      server.use(
        http.all(`${apiUrl}/v1/things`, ({ request }) => {
          sent = request.headers.get('x-csrf-token')
          return HttpResponse.json({ ok: true })
        }),
      )

      await apiClient.request({ url: '/v1/things', method })

      expect(sent).toBe('tok123')
    },
  )

  it('does not send it on a GET', async () => {
    vi.stubGlobal('document', { cookie: 'tis3a_csrf=tok123' })
    let sent: string | null = 'unset'
    server.use(
      http.get(`${apiUrl}/v1/things`, ({ request }) => {
        sent = request.headers.get('x-csrf-token')
        return HttpResponse.json({ ok: true })
      }),
    )

    await apiClient.get('/v1/things')

    expect(sent).toBeNull()
  })
})

describe('apiClient refresh', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.mocked(getRequestHeader).mockReturnValue(undefined)
    vi.mocked(appendResponseHeader).mockClear()
  })

  it('does not refresh a 401 from /v1/auth/*', async () => {
    let refreshes = 0
    server.use(
      http.post(`${apiUrl}/v1/auth/login`, () =>
        HttpResponse.json({ message: 'bad' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, () => {
        refreshes += 1
        return HttpResponse.json({})
      }),
    )

    await expect(apiClient.post('/v1/auth/login', {})).rejects.toMatchObject({
      status: 401,
    })
    expect(refreshes).toBe(0)
  })

  it('sends one refresh for three concurrent 401s and retries each request', async () => {
    let refreshes = 0
    let refreshed = false
    server.use(
      http.get(`${apiUrl}/v1/data/:id`, ({ params }) =>
        refreshed
          ? HttpResponse.json({ id: params.id })
          : HttpResponse.json({ message: 'expired' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, async ({ request }) => {
        refreshes += 1
        expect(await request.json()).toEqual({ client: 'web' })
        await new Promise((resolve) => setTimeout(resolve, 20))
        refreshed = true
        return HttpResponse.json({})
      }),
    )

    const responses = await Promise.all(
      ['1', '2', '3'].map((id) => apiClient.get(`/v1/data/${id}`)),
    )

    expect(refreshes).toBe(1)
    expect(responses.map((r) => r.data)).toEqual([
      { id: '1' },
      { id: '2' },
      { id: '3' },
    ])
  })

  it('does not refresh a second time when the retry is a 401 too', async () => {
    let refreshes = 0
    server.use(
      http.get(`${apiUrl}/v1/data`, () =>
        HttpResponse.json({ message: 'no' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, () => {
        refreshes += 1
        return HttpResponse.json({})
      }),
    )

    await expect(apiClient.get('/v1/data')).rejects.toMatchObject({
      status: 401,
    })
    expect(refreshes).toBe(1)
  })

  it('during SSR, passes the refresh cookies to the browser and retries with them', async () => {
    vi.mocked(getRequestHeader).mockReturnValue('tis3a_at=old; tis3a_csrf=c0')
    let retried: { cookie: string | null; csrf: string | null } | undefined
    server.use(
      http.post(`${apiUrl}/v1/things`, ({ request }) => {
        if (request.headers.get('cookie')?.includes('tis3a_at=old')) {
          return HttpResponse.json({ message: 'expired' }, { status: 401 })
        }
        retried = {
          cookie: request.headers.get('cookie'),
          csrf: request.headers.get('x-csrf-token'),
        }
        return HttpResponse.json({ ok: true })
      }),
      http.post(
        `${apiUrl}/v1/auth/refresh`,
        () =>
          new HttpResponse(null, {
            headers: [
              ['set-cookie', 'tis3a_at=new; Path=/; HttpOnly'],
              ['set-cookie', 'tis3a_csrf=c1; Path=/'],
            ],
          }),
      ),
    )

    await apiClient.post('/v1/things', {})

    expect(appendResponseHeader).toHaveBeenCalledTimes(2)
    expect(appendResponseHeader).toHaveBeenCalledWith(
      'set-cookie',
      'tis3a_at=new; Path=/; HttpOnly',
    )
    expect(retried).toEqual({
      cookie: 'tis3a_at=new; tis3a_csrf=c1',
      csrf: 'c1',
    })
  })

  it('during SSR, throws a redirect to /login?expired=1 when the refresh fails', async () => {
    server.use(
      http.get(`${apiUrl}/v1/data`, () =>
        HttpResponse.json({ message: 'expired' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, () =>
        HttpResponse.json({ message: 'x' }, { status: 401 }),
      ),
    )

    const failure = await apiClient.get('/v1/data').catch((e: unknown) => e)

    expect(isRedirect(failure)).toBe(true)
    expect((failure as { options: { href: string } }).options.href).toBe(
      '/login?expired=1',
    )
  })

  it('with quietAuth, hands the 401 back instead of leaving for /login when the refresh fails', async () => {
    server.use(
      http.get(`${apiUrl}/v1/quiet`, () =>
        HttpResponse.json({ message: 'no' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, () =>
        HttpResponse.json({ message: 'x' }, { status: 401 }),
      ),
    )

    const failure = await apiClient
      .get('/v1/quiet', { quietAuth: true })
      .catch((e: unknown) => e)

    expect(failure).toBeInstanceOf(ApiError)
    expect(failure).toMatchObject({ status: 401 })
  })

  // Last: the redirect guard is module state, one navigation per page load.
  it('redirects once to /login?expired=1 when the refresh fails', async () => {
    const assign = vi.fn()
    vi.stubGlobal('window', { location: { assign } })
    server.use(
      http.get(`${apiUrl}/v1/data/:id`, () =>
        HttpResponse.json({ message: 'expired' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, () =>
        HttpResponse.json(
          { module: 'auth', statusCodeKey: 'refreshInvalid', message: 'x' },
          { status: 401 },
        ),
      ),
    )

    const results = await Promise.allSettled(
      ['1', '2', '3'].map((id) => apiClient.get(`/v1/data/${id}`)),
    )

    expect(results.every((r) => r.status === 'rejected')).toBe(true)
    expect(assign).toHaveBeenCalledTimes(1)
    expect(assign).toHaveBeenCalledWith('/login?expired=1')
  })
})
