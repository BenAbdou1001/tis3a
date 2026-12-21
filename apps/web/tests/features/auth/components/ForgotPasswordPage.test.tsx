import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ForgotPasswordPage } from '@/features/auth'
import { apiUrl } from '../../../mocks/handlers'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const forgotUrl = `${apiUrl}/v1/auth/password/forgot`
const sent = 'إن كان لهذا البريد حساب، فسيصله رابط إعادة التعيين.'

async function submit(email: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('البريد الإلكتروني'), email)
  await user.click(screen.getByRole('button', { name: 'إرسال الرابط' }))
}

describe('ForgotPasswordPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it.each(['known@example.com', 'nobody@example.com'])(
    'shows the same confirmation for %s',
    async (email) => {
      let body: unknown
      server.use(
        http.post(forgotUrl, async ({ request }) => {
          body = await request.json()
          return new HttpResponse(null, { status: 202 })
        }),
      )
      await renderWithRouter(<ForgotPasswordPage />)
      await submit(email)

      expect(await screen.findByRole('alert')).toHaveTextContent(sent)
      expect(body).toEqual({ email })
      expect(screen.queryByLabelText('البريد الإلكتروني')).toBeNull()
    },
  )

  it('asks for a valid email before sending anything', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<ForgotPasswordPage />)
    await user.click(screen.getByRole('button', { name: 'إرسال الرابط' }))
    expect(await screen.findByText('أدخل بريدك الإلكتروني.')).toBeVisible()
  })

  it('shows the catalogue message with the form kept when the server fails', async () => {
    server.use(http.post(forgotUrl, () => HttpResponse.error()))
    await renderWithRouter(<ForgotPasswordPage />)
    await submit('salma@example.com')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر إكمال العملية. حاول مرة أخرى.',
    )
    expect(screen.getByRole('button', { name: 'إرسال الرابط' })).toBeEnabled()
  })

  it('links back to sign-in', async () => {
    await renderWithRouter(<ForgotPasswordPage />)
    expect(
      screen.getByRole('link', { name: 'العودة إلى تسجيل الدخول' }),
    ).toHaveAttribute('href', '/login')
  })
})
