import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LoginPage, authKeys } from '@/features/auth'
import { apiUrl } from '../../../mocks/handlers'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { errorFixture, sessionFixture } from '../../../mocks/fixtures/auth'

const loginUrl = `${apiUrl}/v1/auth/login`

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    screen.getByLabelText('البريد الإلكتروني'),
    'salma@example.com',
  )
  await user.type(screen.getByLabelText('كلمة المرور'), 'secret-password')
  await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))
}

describe('LoginPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('sends a new user to onboarding and seeds the signed-in user', async () => {
    let body: unknown
    server.use(
      http.post(loginUrl, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(sessionFixture({ onboarded: false }))
      }),
    )
    const user = userEvent.setup()
    const { router, queryClient } = await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/onboarding'),
    )
    expect(body).toEqual({
      email: 'salma@example.com',
      password: 'secret-password',
      client: 'web',
    })
    expect(queryClient.getQueryData(authKeys.me)).toMatchObject({
      email: 'salma@example.com',
    })
  })

  it('sends a returning user to Today', async () => {
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json(sessionFixture({ onboarded: true })),
      ),
    )
    const user = userEvent.setup()
    const { router } = await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)
    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
  })

  it('shows one generic message for a wrong password and keeps the form', async () => {
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json(errorFixture('auth', 'invalidCredentials'), {
          status: 401,
        }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    )
    expect(screen.getByLabelText('البريد الإلكتروني')).toHaveValue(
      'salma@example.com',
    )
    expect(screen.getByRole('button', { name: 'تسجيل الدخول' })).toBeEnabled()
  })

  it('points a Google account at the Google button', async () => {
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json(errorFixture('auth', 'useGoogle'), { status: 409 }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Google')
  })

  it('says how many minutes are left when sign-in is throttled', async () => {
    server.use(
      http.post(loginUrl, () =>
        HttpResponse.json(
          errorFixture('auth', 'tooManyAttempts', { retryAfterSeconds: 540 }),
          { status: 429 },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('بعد 9 دقائق')
  })

  it('shows the generic message with the form kept when the server fails', async () => {
    server.use(http.post(loginUrl, () => HttpResponse.error()))
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر إكمال العملية. حاول مرة أخرى.',
    )
  })

  it('disables the button while the request is pending', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post(loginUrl, async () => {
        await gate
        return HttpResponse.json(sessionFixture({ onboarded: true }))
      }),
    )
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    await fillAndSubmit(user)

    expect(
      await screen.findByRole('button', { name: 'جارٍ التنفيذ…' }),
    ).toBeDisabled()
    release()
  })

  it('asks for the email and the password before sending anything', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    await user.click(screen.getByRole('button', { name: 'تسجيل الدخول' }))

    expect(await screen.findByText('أدخل بريدك الإلكتروني.')).toBeVisible()
    expect(screen.getByText('أدخل كلمة المرور.')).toBeVisible()
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeInvalid()
  })

  it('opens without any error showing', async () => {
    await renderWithRouter(<LoginPage />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeValid()
  })

  it('shows and hides the password', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<LoginPage />)
    const input = screen.getByLabelText('كلمة المرور')
    expect(input).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'إظهار كلمة المرور' }))
    expect(input).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'إخفاء كلمة المرور' }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it('offers Google as a real link, so it works without JavaScript', async () => {
    await renderWithRouter(<LoginPage />)
    expect(
      screen.getByRole('link', { name: 'المتابعة باستخدام Google' }),
    ).toHaveAttribute('href', `${apiUrl}/v1/auth/google`)
  })

  it('links to password recovery and to sign-up', async () => {
    await renderWithRouter(<LoginPage />)
    expect(
      screen.getByRole('link', { name: 'نسيت كلمة المرور؟' }),
    ).toHaveAttribute('href', '/forgot-password')
    expect(screen.getByRole('link', { name: 'إنشاء حساب' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('shows the Google failure banner, and the expired-session one', async () => {
    await renderWithRouter(<LoginPage googleFailed expired />)
    const alerts = screen.getAllByRole('alert')
    expect(alerts).toHaveLength(2)
    expect(alerts[0]).toHaveTextContent('تعذّر تسجيل الدخول بحساب Google')
    expect(alerts[1]).toHaveTextContent('انتهت جلستك')
  })
})
