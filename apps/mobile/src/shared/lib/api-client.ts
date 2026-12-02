import axios from 'axios'
import { ApiError } from '../types'
import { env } from './env'

// The one axios instance (same client as apps/web). Never call axios/fetch anywhere else; only
// features/<feature>/api/service.ts uses it. The bearer token and 401 handling arrive with auth.
export const apiClient = axios.create({
  baseURL: env.EXPO_PUBLIC_API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
})

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  if (!axios.isAxiosError(error)) {
    return Promise.reject(error)
  }
  const body: unknown = error.response?.data
  const message =
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
      ? body.message
      : error.message
  return Promise.reject(
    new ApiError(error.response?.status ?? 0, message, body),
  )
})
