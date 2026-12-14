import { afterAll, beforeAll } from 'vitest'
import { apiClient } from '@/shared/lib/api-client'

// In jsdom axios would use XHR, which enforces CORS against the API origin and MSW sends no CORS headers.
// `fetch` (Node's) is not bound by it, and MSW intercepts it all the same. Call once at the top of a component test.
export function useFetchAdapter() {
  const original = apiClient.defaults.adapter
  beforeAll(() => {
    apiClient.defaults.adapter = 'fetch'
  })
  afterAll(() => {
    apiClient.defaults.adapter = original
  })
}
