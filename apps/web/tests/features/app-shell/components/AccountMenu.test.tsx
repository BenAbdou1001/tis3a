import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { authKeys } from '@/features/auth'
import { useToastStore } from '@/shared/stores/toast-store'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import { meFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderGuardedApp } from '../../../mocks/render-guarded-app'
import { server } from '../../../mocks/server'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderAppShell } from '../../../mocks/render-app-shell'

const signedIn = () =>
  server.use(
    http.get(`${apiUrl}/v1/me`, () =>
      HttpResponse.json({ data: meFixture({ onboarded: true }) }),
    ),
  )

describe('account menu', () => {
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    restoreBrowserGlobals()
    document.documentElement.classList.remove('dark')
  })

  it('opens right-to-left', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )

    expect(await screen.findByRole('menu')).toHaveAttribute('dir', 'rtl')
  })

  it('marks System as the current theme at first', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )

    expect(
      screen.getByRole('menuitemradio', { name: 'حسب الجهاز' }),
    ).toHaveAttribute('aria-checked', 'true')
  })

  it('switches to dark, remembers it and marks it current', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )
    await user.click(await screen.findByRole('menuitemradio', { name: 'داكن' }))

    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem('theme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: 'قائمة الحساب' }))
    expect(screen.getByRole('menuitemradio', { name: 'داكن' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('switches back to light', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )
    await user.click(await screen.findByRole('menuitemradio', { name: 'داكن' }))
    await user.click(screen.getByRole('button', { name: 'قائمة الحساب' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'فاتح' }))

    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem('theme')).toBe('light')
  })
})

describe('account menu: signed-in user', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  const open = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(await screen.findByRole('button', { name: 'قائمة الحساب' }))

  it('shows the name and email, Settings and Sign out', async () => {
    signedIn()
    const user = userEvent.setup()
    await renderGuardedApp('/today')
    await open(user)

    expect(await screen.findByText('سلمى')).toBeVisible()
    expect(screen.getByText('salma@example.com')).toBeVisible()
    expect(screen.getByRole('menuitem', { name: 'الإعدادات' })).toBeVisible()
    expect(screen.getByRole('menuitem', { name: 'تسجيل الخروج' })).toBeVisible()
  })

  it('signs out: posts logout, empties the cache and goes to the landing page', async () => {
    signedIn()
    let body: unknown
    server.use(
      http.post(`${apiUrl}/v1/auth/logout`, async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    const { router, queryClient } = await renderGuardedApp('/today')
    await open(user)

    // After sign-out the landing guard asks for the user again: nobody.
    server.use(
      http.get(`${apiUrl}/v1/me`, () =>
        HttpResponse.json({ message: 'no' }, { status: 401 }),
      ),
      http.post(`${apiUrl}/v1/auth/refresh`, () =>
        HttpResponse.json({ message: 'no' }, { status: 401 }),
      ),
    )
    await user.click(
      await screen.findByRole('menuitem', { name: 'تسجيل الخروج' }),
    )

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(body).toEqual({ client: 'web' })
    expect(queryClient.getQueryData(authKeys.me)).toBeNull()
    expect(await screen.findByText('landing')).toBeVisible()
  })

  it('stays signed in and says so when the request fails', async () => {
    signedIn()
    server.use(
      http.post(`${apiUrl}/v1/auth/logout`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    )
    const user = userEvent.setup()
    const { router, queryClient } = await renderGuardedApp('/today')
    await open(user)
    await user.click(
      await screen.findByRole('menuitem', { name: 'تسجيل الخروج' }),
    )

    await waitFor(() =>
      expect(useToastStore.getState().current?.message).toBe(
        'تعذّر إكمال العملية. حاول مرة أخرى.',
      ),
    )
    expect(router.state.location.pathname).toBe('/today')
    expect(queryClient.getQueryData(authKeys.me)).toMatchObject({
      email: 'salma@example.com',
    })
  })
})
