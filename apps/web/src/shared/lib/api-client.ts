import axios from 'axios'
import type { AxiosError } from 'axios'
import { createIsomorphicFn } from '@tanstack/react-start'
import {
  appendResponseHeader,
  getRequest,
  getRequestHeader,
} from '@tanstack/react-start/server'
import { redirect } from '@tanstack/react-router'
import { env } from './env'
import { mergeCookies, readCookie } from './cookies'
import { ApiError } from '../types'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Set on the one retry after a refresh, so a second 401 is not refreshed again. */
    _retried?: boolean
    /** A failed refresh is the answer ("not signed in"), not a reason to leave the page: the caller decides. */
    quietAuth?: boolean
  }
}

const CSRF_COOKIE = 'tis3a_csrf'
const MUTATIONS = new Set(['post', 'put', 'patch', 'delete'])
const LOGIN_EXPIRED = '/login?expired=1'

// During SSR the browser's cookie is not attached automatically, so forward it.
const getServerCookie = createIsomorphicFn()
  .server(() => getRequestHeader('cookie'))
  .client(() => undefined)

// A refresh made during SSR answers the web server, not the browser: pass its cookies on in our own response.
const forwardSetCookies = createIsomorphicFn()
  .server((setCookies: readonly string[]) => {
    for (const cookie of setCookies) {
      appendResponseHeader('set-cookie', cookie)
    }
  })
  .client(() => {})

// What "the same session" means for sharing a refresh: the tab in the browser, one incoming request on the server
// (a module-level promise there would hand one user's refresh to another).
const browserScope = {}
const refreshScope = createIsomorphicFn()
  .server((): object => getRequest())
  .client((): object => browserScope)

let leaving = false // browser only: the first failed refresh navigates, the rest must not.
function goToLogin(): void {
  if (typeof window === 'undefined') {
    throw redirect({ href: LOGIN_EXPIRED })
  }
  if (leaving) {
    return
  }
  leaving = true
  window.location.assign(LOGIN_EXPIRED)
}

// The one axios instance. Never call axios/fetch anywhere else: configure here, use everywhere.
export const apiClient = axios.create({
  baseURL: env.VITE_API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  // A retry after a server-side refresh already carries the refreshed cookie; otherwise forward the incoming one.
  if (!config.headers.has('Cookie')) {
    const cookie = getServerCookie()
    if (cookie) {
      config.headers.set('Cookie', cookie)
    }
  }
  if (MUTATIONS.has(config.method?.toLowerCase() ?? '')) {
    const cookies = config.headers.has('Cookie')
      ? String(config.headers.get('Cookie'))
      : typeof document === 'undefined'
        ? undefined
        : document.cookie
    const csrf = readCookie(cookies, CSRF_COOKIE)
    if (csrf) {
      config.headers.set('x-csrf-token', csrf)
    }
  }
  // Multipart uploads: the browser writes the boundary itself, so the JSON default must not be sent.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }
  return config
})

const refreshes = new WeakMap<object, Promise<readonly string[]>>()

/** One refresh per scope; concurrent 401s await the same promise. Resolves to the `Set-Cookie` values (server only). */
function refresh(): Promise<readonly string[]> {
  const scope = refreshScope()
  let pending = refreshes.get(scope)
  if (!pending) {
    pending = apiClient
      .post('/v1/auth/refresh', { client: 'web' })
      .then((response) => {
        const setCookies = (response.headers['set-cookie'] ?? []) as string[]
        forwardSetCookies(setCookies)
        return setCookies
      })
      .finally(() => refreshes.delete(scope))
    refreshes.set(scope, pending)
  }
  return pending
}

async function toApiError(error: AxiosError): Promise<ApiError> {
  let body: unknown = error.response?.data
  // A `responseType: 'blob'` request (a download) receives the error envelope as a Blob too.
  if (body instanceof Blob && body.type.includes('json')) {
    try {
      body = JSON.parse(await body.text()) as unknown
    } catch {
      // Not a readable envelope: keep the Blob, the generic message applies.
    }
  }
  const message =
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
      ? body.message
      : error.message
  return new ApiError(error.response?.status ?? 0, message, body)
}

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error)) {
    throw error
  }
  const config = error.config
  if (
    error.response?.status !== 401 ||
    !config ||
    config._retried ||
    config.url?.startsWith('/v1/auth/')
  ) {
    throw await toApiError(error)
  }

  let setCookies: readonly string[]
  try {
    setCookies = await refresh()
  } catch {
    if (!config.quietAuth) {
      goToLogin()
    }
    throw await toApiError(error)
  }
  if (setCookies.length > 0) {
    config.headers.set(
      'Cookie',
      mergeCookies(String(config.headers.get('Cookie') ?? ''), setCookies),
    )
  }
  return apiClient.request({ ...config, _retried: true })
})
