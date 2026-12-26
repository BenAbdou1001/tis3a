import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authKeys } from '@/features/auth'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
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

const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await renderAppShell('/today')
  await user.click(await screen.findByRole('button', { name: 'قائمة الحساب' }))
}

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

  it('says the current theme in its row, and opens the choices under it', async () => {
    const user = userEvent.setup()
    await openMenu(user)
    const row = screen.getByRole('menuitem', { name: 'المظهر حسب الجهاز' })
    expect(row).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('menuitemradio')).toBeNull()

    await user.click(row)

    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: 'حسب الجهاز' }),
    ).toHaveAttribute('aria-checked', 'true')
    await user.click(row)
    expect(screen.queryByRole('menuitemradio')).toBeNull()
  })

  it('switches the theme with the menu still open, and remembers it', async () => {
    const user = userEvent.setup()
    await openMenu(user)
    await user.click(screen.getByRole('menuitem', { name: /^المظهر/ }))
    await user.click(screen.getByRole('menuitemradio', { name: 'داكن' }))

    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem('theme')).toBe('dark')
    expect(screen.getByRole('menuitem', { name: 'المظهر داكن' })).toBeVisible()
    expect(screen.getByRole('menuitemradio', { name: 'داكن' })).toHaveAttribute(
      'aria-checked',
      'true',
    )

    await user.click(screen.getByRole('menuitemradio', { name: 'فاتح' }))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem('theme')).toBe('light')
  })

  it('offers both languages by their own names, under the row on small screens', async () => {
    const user = userEvent.setup()
    await openMenu(user)
    await user.click(screen.getByRole('menuitem', { name: 'اللغة العربية' }))

    expect(
      await screen.findByRole('menuitemradio', { name: 'العربية' }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: 'English' }),
    ).toHaveAttribute('lang', 'en')
  })

  it('opens the languages in a second menu on desktop', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(min-width: 64rem)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    const user = userEvent.setup()
    await openMenu(user)
    await user.click(screen.getByRole('menuitem', { name: 'اللغة العربية' }))

    const beside = await screen.findByRole('menu', { name: 'اللغة العربية' })
    expect(
      within(beside).getByRole('menuitemradio', { name: 'English' }),
    ).toBeVisible()
  })

  it('works from the keyboard', async () => {
    const user = userEvent.setup()
    await openMenu(user)
    screen.getByRole('menuitem', { name: /^المظهر/ }).focus()
    await user.keyboard('{Enter}{ArrowDown}{ArrowDown}{Enter}')
    expect(window.localStorage.getItem('theme')).toBe('dark')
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

  it('shows the guide again: every guide waits, from Today on', async () => {
    signedIn()
    window.sessionStorage.setItem('guide-later:review', '1')
    const user = userEvent.setup()
    const { router } = await renderGuardedApp('/week')
    await open(user)
    await user.click(
      await screen.findByRole('menuitem', { name: /^عرض الإرشاد من جديد/ }),
    )

    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    const { owner, week, replays, reset } = useFirstWeekStore.getState()
    expect(owner).toBe(meFixture().id)
    expect(week).toMatchObject({ today: 'morning', weekGuide: 'all' })
    // Never the first day or week again.
    expect(week.evening! < '2026').toBe(true)
    expect(week.review! < '2026').toBe(true)
    expect(replays).toBe(1)
    expect(window.sessionStorage.getItem('guide-later:review')).toBeNull()
    reset()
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
