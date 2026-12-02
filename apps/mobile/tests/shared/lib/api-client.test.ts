import { http, HttpResponse } from 'msw'
import { apiClient } from '@/shared/lib/api-client'
import { ApiError } from '@/shared/types'
import { apiUrl } from '../../mocks/handlers'
import { server } from '../../mocks/server'

describe('apiClient', () => {
  it('turns an error response into an ApiError carrying status and message', async () => {
    server.use(
      http.get(`${apiUrl}/v1/missing`, () =>
        HttpResponse.json({ message: 'Not found' }, { status: 404 }),
      ),
    )

    const error: unknown = await apiClient
      .get('/v1/missing')
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, message: 'Not found' })
  })
})
