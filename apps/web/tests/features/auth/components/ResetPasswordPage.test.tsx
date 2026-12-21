import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ResetPasswordPage, authKeys } from '@/features/auth'
import { apiUrl } from '../../../mocks/handlers'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { errorFixture, sessionFixture } from '../../../mocks/fixtures/auth'

const resetUrl = `${apiUrl}/v1/auth/password/reset`

async function fill(password: string, confirm: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('كلمة المرور الجديدة'), password)
  await user.type(screen.getByLabelText('تأكيد كلمة المرور'), confirm)
  await user.click(screen.getByRole('button', { name: 'حفظ كلمة المرور' }))
}

describe('ResetPasswordPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('signs in and goes to Today on success', async () => {
    let body: unknown
    server.use(
      http.post(resetUrl, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(sessionFixture({ onboarded: true }))
      }),
    )
    const { router, queryClient } = await renderWithRouter(
      <ResetPasswordPage token="tok-1" />,
    )
    await fill('new-password-1', 'new-password-1')

    await waitFor(() => expect(router.state.location.pathname).toBe('/today'))
    expect(body).toEqual({
      token: 'tok-1',
      password: 'new-password-1',
      client: 'web',
    })
    expect(queryClient.getQueryData(authKeys.me)).toMatchObject({
      email: 'salma@example.com',
    })
  })

  it('goes to onboarding for a first-run user', async () => {
    server.use(
      http.post(resetUrl, () =>
        HttpResponse.json(sessionFixture({ onboarded: false })),
      ),
    )
    const { router } = await renderWithRouter(
      <ResetPasswordPage token="tok-1" />,
    )
    await fill('new-password-1', 'new-password-1')
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/onboarding'),
    )
  })

  it('blocks mismatched passwords with a field error and sends nothing', async () => {
    let called = false
    server.use(
      http.post(resetUrl, () => {
        called = true
        return HttpResponse.json(sessionFixture())
      }),
    )
    await renderWithRouter(<ResetPasswordPage token="tok-1" />)
    await fill('new-password-1', 'new-password-2')

    expect(await screen.findByText('كلمتا المرور غير متطابقتين.')).toBeVisible()
    expect(screen.getByLabelText('تأكيد كلمة المرور')).toBeInvalid()
    expect(called).toBe(false)
  })

  it('refuses a short password', async () => {
    await renderWithRouter(<ResetPasswordPage token="tok-1" />)
    await fill('short', 'short')
    expect(
      await screen.findByText('اكتب كلمة مرور من 10 أحرف على الأقل.'),
    ).toBeVisible()
  })

  it('offers a new link when the server says the token expired', async () => {
    server.use(
      http.post(resetUrl, () =>
        HttpResponse.json(errorFixture('auth', 'tokenInvalid'), {
          status: 401,
        }),
      ),
    )
    await renderWithRouter(<ResetPasswordPage token="old" />)
    await fill('new-password-1', 'new-password-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'انتهت صلاحية هذا الرابط أو لم يعد صالحًا. اطلب رابطًا جديدًا.',
    )
    expect(
      screen.getByRole('link', { name: 'اطلب رابطًا جديدًا' }),
    ).toHaveAttribute('href', '/forgot-password')
    expect(screen.queryByLabelText('كلمة المرور الجديدة')).toBeNull()
  })

  it('shows the invalid-link state at once when there is no token', async () => {
    await renderWithRouter(<ResetPasswordPage />)
    expect(screen.getByRole('link', { name: 'اطلب رابطًا جديدًا' })).toBeVisible()
    expect(screen.queryByLabelText('كلمة المرور الجديدة')).toBeNull()
  })

  it('shows the catalogue message with the form kept on a server failure', async () => {
    server.use(http.post(resetUrl, () => HttpResponse.error()))
    await renderWithRouter(<ResetPasswordPage token="tok-1" />)
    await fill('new-password-1', 'new-password-1')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر إكمال العملية. حاول مرة أخرى.',
    )
    expect(screen.getByLabelText('كلمة المرور الجديدة')).toBeVisible()
  })
})
