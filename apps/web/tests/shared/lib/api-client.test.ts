// @vitest-environment node
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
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
})
