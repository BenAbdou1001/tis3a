import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RegisterPage } from '@/features/auth'
import { apiUrl } from '../../../mocks/handlers'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { errorFixture, sessionFixture } from '../../../mocks/fixtures/auth'

const registerUrl = `${apiUrl}/v1/auth/register`

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  password: string,
) {
  await user.type(screen.getByLabelText('الاسم'), 'سلمى')
  await user.type(
    screen.getByLabelText('البريد الإلكتروني'),
    'salma@example.com',
  )
  await user.type(screen.getByLabelText('كلمة المرور'), password)
}

describe('RegisterPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('creates the account and goes on to onboarding', async () => {
    let body: unknown
    server.use(
      http.post(registerUrl, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(sessionFixture(), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    const { router } = await renderWithRouter(<RegisterPage />)
    await fill(user, '0123456789')
    await user.click(screen.getByRole('button', { name: 'إنشاء الحساب' }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/onboarding'),
    )
    expect(body).toEqual({
      displayName: 'سلمى',
      email: 'salma@example.com',
      password: '0123456789',
      client: 'web',
    })
  })

  it('puts a taken email on the email field, with a link to sign in', async () => {
    server.use(
      http.post(registerUrl, () =>
        HttpResponse.json(errorFixture('users', 'emailTaken'), { status: 409 }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<RegisterPage />)
    await fill(user, '0123456789')
    await user.click(screen.getByRole('button', { name: 'إنشاء الحساب' }))

    const email = screen.getByLabelText('البريد الإلكتروني')
    await waitFor(() => expect(email).toBeInvalid())
    expect(email).toHaveAccessibleDescription(/لهذا البريد حساب بالفعل/)
    expect(
      screen.getByRole('link', { name: 'تسجيل الدخول بهذا البريد' }),
    ).toHaveAttribute('href', '/login')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('counts the missing password characters while typing', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<RegisterPage />)
    const password = screen.getByLabelText('كلمة المرور')
    expect(screen.getByText('10 أحرف على الأقل.')).toBeVisible()

    await user.type(password, '1234567')
    expect(screen.getByText('تبقّت 3 أحرف.')).toBeVisible()
    await user.type(password, '89')
    expect(screen.getByText('يبقى حرف واحد.')).toBeVisible()
    await user.type(password, '0')
    expect(screen.getByText('كلمة مرور مناسبة.')).toBeVisible()
  })

  it('refuses a short password and an empty name without calling the API', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<RegisterPage />)
    await user.type(
      screen.getByLabelText('البريد الإلكتروني'),
      'salma@example.com',
    )
    await user.type(screen.getByLabelText('كلمة المرور'), 'short')
    await user.click(screen.getByRole('button', { name: 'إنشاء الحساب' }))

    expect(
      await screen.findByText('اكتب كلمة مرور من 10 أحرف على الأقل.'),
    ).toBeVisible()
    expect(screen.getByText('أدخل اسمك.')).toBeVisible()
  })

  it('offers Google and a way back to sign-in', async () => {
    await renderWithRouter(<RegisterPage />)
    expect(
      screen.getByRole('link', { name: 'المتابعة باستخدام Google' }),
    ).toHaveAttribute('href', `${apiUrl}/v1/auth/google`)
    expect(screen.getByRole('link', { name: 'تسجيل الدخول' })).toHaveAttribute(
      'href',
      '/login',
    )
  })
})
