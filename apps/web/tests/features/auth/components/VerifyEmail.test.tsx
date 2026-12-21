import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VerifyEmailBanner, VerifyEmailPage } from '@/features/auth'
import { apiUrl } from '../../../mocks/handlers'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'

const verifyUrl = `${apiUrl}/v1/auth/email/verify`
const meUrl = `${apiUrl}/v1/me`

describe('VerifyEmailPage', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the pending state, then a confirmation linking to Today', async () => {
    let calls = 0
    let body: unknown
    server.use(
      http.post(verifyUrl, async ({ request }) => {
        calls += 1
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderWithRouter(<VerifyEmailPage token="tok-1" />)
    expect(screen.getByText('جارٍ التحقق من بريدك…')).toBeVisible()

    expect(await screen.findByText('تأكّد بريدك')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'الانتقال إلى اليوم' }),
    ).toHaveAttribute('href', '/today')
    expect(body).toEqual({ token: 'tok-1' })
    expect(calls).toBe(1)
  })

  it('shows the error with a sign-in link for a bad token', async () => {
    server.use(
      http.post(verifyUrl, () =>
        HttpResponse.json(errorFixture('auth', 'tokenInvalid'), {
          status: 401,
        }),
      ),
    )
    await renderWithRouter(<VerifyEmailPage token="old" />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'انتهت صلاحية هذا الرابط أو لم يعد صالحًا. اطلب رابطًا جديدًا.',
    )
    expect(screen.getByRole('link', { name: 'تسجيل الدخول' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it('fails at once without a token and sends nothing', async () => {
    let called = false
    server.use(
      http.post(verifyUrl, () => {
        called = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderWithRouter(<VerifyEmailPage />)
    expect(screen.getByRole('alert')).toBeVisible()
    expect(called).toBe(false)
  })
})

describe('VerifyEmailBanner', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows until the email is verified', async () => {
    server.use(
      http.get(meUrl, () =>
        HttpResponse.json({ data: meFixture({ emailVerified: false }) }),
      ),
    )
    await renderWithRouter(<VerifyEmailBanner />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'أكّد بريدك الإلكتروني',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('salma@example.com')
  })

  it('is absent once verified', async () => {
    let asked = false
    server.use(
      http.get(meUrl, () => {
        asked = true
        return HttpResponse.json({ data: meFixture({ emailVerified: true }) })
      }),
    )
    await renderWithRouter(<VerifyEmailBanner />)
    await vi.waitFor(() => expect(asked).toBe(true))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
