import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { authKeys } from '@/features/auth'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import {
  errorFixture,
  meFixture,
  sessionFixture,
} from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderGuardedApp } from '../../../mocks/render-guarded-app'
import { server } from '../../../mocks/server'

const meUrl = `${apiUrl}/v1/me`

const signedIn = (onboarded: boolean) =>
  server.use(
    http.get(meUrl, () =>
      HttpResponse.json({ data: meFixture({ onboarded }) }),
    ),
  )

const signedOut = () =>
  server.use(
    http.get(meUrl, () =>
      HttpResponse.json({ message: 'no' }, { status: 401 }),
    ),
    http.post(`${apiUrl}/v1/auth/refresh`, () =>
      HttpResponse.json(errorFixture('auth', 'refreshInvalid'), {
        status: 401,
      }),
    ),
  )

describe('session guards', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('sends a signed-out visit to sign-in with the path to return to', async () => {
    signedOut()
    const { router } = await renderGuardedApp('/week?week=2026-12-14')

    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toEqual({
      next: '/week?week=2026-12-14',
    })
    expect(await screen.findByLabelText('البريد الإلكتروني')).toBeVisible()
  })

  it('treats a session whose account is gone as signed out', async () => {
    server.use(
      http.get(meUrl, () =>
        HttpResponse.json(errorFixture('users', 'notFound'), { status: 404 }),
      ),
    )
    const { router } = await renderGuardedApp('/today')

    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toEqual({ next: '/today' })
  })

  it('sends a first-run user to onboarding', async () => {
    signedIn(false)
    const { router } = await renderGuardedApp('/today')

    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('keeps a first-run user on onboarding', async () => {
    signedIn(false)
    const { router } = await renderGuardedApp('/onboarding?step=2')

    expect(router.state.location.pathname).toBe('/onboarding')
    expect(await screen.findByText('onboarding')).toBeVisible()
  })

  it('keeps a first-run user on step 3 when the page reloads', async () => {
    signedIn(false)
    const { router } = await renderGuardedApp('/onboarding?step=3')

    expect(router.state.location.pathname).toBe('/onboarding')
    expect(router.state.location.search).toEqual({ step: 3 })
  })

  it('sends a signed-out visit to onboarding to sign-in, and an onboarded user to Today', async () => {
    signedOut()
    const out = await renderGuardedApp('/onboarding')
    expect(out.router.state.location.pathname).toBe('/login')
    expect(out.router.state.location.search).toEqual({
      next: '/onboarding?step=2',
    })
    out.unmount()

    signedIn(true)
    const done = await renderGuardedApp('/onboarding')
    expect(done.router.state.location.pathname).toBe('/today')
  })

  it('shows the page to a signed-in, onboarded user', async () => {
    signedIn(true)
    const { router } = await renderGuardedApp('/week')

    expect(router.state.location.pathname).toBe('/week')
    expect(await screen.findByText('page week')).toBeVisible()
  })

  it('returns to the page the guard turned away after signing in', async () => {
    signedOut()
    const user = userEvent.setup()
    const { router } = await renderGuardedApp('/week')
    server.use(
      http.post(`${apiUrl}/v1/auth/login`, () =>
        HttpResponse.json(sessionFixture({ onboarded: true })),
      ),
    )

    await user.type(
      await screen.findByLabelText('البريد الإلكتروني'),
      'salma@example.com',
    )
    await user.type(screen.getByLabelText('كلمة المرور'), 'secret-password')
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/week'))
  })

  it('sends a signed-in, onboarded user from / and every _auth page to Today', async () => {
    signedIn(true)
    const home = await renderGuardedApp('/')
    expect(home.router.state.location.pathname).toBe('/today')
    home.unmount()

    const login = await renderGuardedApp('/login')
    expect(login.router.state.location.pathname).toBe('/today')
    login.unmount()

    const recovery = await renderGuardedApp('/verify-email')
    expect(recovery.router.state.location.pathname).toBe('/today')
  })

  it('leaves / and /login to a first-run user and to a failed lookup', async () => {
    signedIn(false)
    const first = await renderGuardedApp('/')
    expect(first.router.state.location.pathname).toBe('/')
    first.unmount()

    server.use(http.get(meUrl, () => HttpResponse.json({}, { status: 500 })))
    const failed = await renderGuardedApp('/login')
    expect(failed.router.state.location.pathname).toBe('/login')
  })

  it('shows the error page, not sign-in, when the session lookup fails', async () => {
    server.use(http.get(meUrl, () => HttpResponse.json({}, { status: 500 })))
    const { router } = await renderGuardedApp('/today')

    expect(router.state.location.pathname).toBe('/today')
    expect(await screen.findByText('app failed')).toBeVisible()
  })

  it('asks for the user once, then reads the cache', async () => {
    let calls = 0
    server.use(
      http.get(meUrl, () => {
        calls += 1
        return HttpResponse.json({ data: meFixture({ onboarded: true }) })
      }),
    )
    const { router, queryClient } = await renderGuardedApp('/today')
    await router.navigate({ to: '/week' })

    expect(calls).toBe(1)
    expect(queryClient.getQueryState(authKeys.me)?.status).toBe('success')
  })
})
