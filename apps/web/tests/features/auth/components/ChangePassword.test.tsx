import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ChangePassword } from '@/features/auth'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { apiUrl } from '../../../mocks/handlers'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { errorFixture, sessionFixture } from '../../../mocks/fixtures/auth'

const url = `${apiUrl}/v1/me/password`

async function fill(current: string, next: string) {
  const user = userEvent.setup()
  await user.click(
    await screen.findByRole('button', { name: 'تغيير كلمة المرور' }),
  )
  await user.type(screen.getByLabelText('كلمة المرور الحالية'), current)
  await user.type(screen.getByLabelText('كلمة المرور الجديدة'), next)
  await user.type(screen.getByLabelText('تأكيد كلمة المرور'), next)
  await user.click(screen.getByRole('button', { name: 'حفظ كلمة المرور' }))
  return user
}

describe('ChangePassword', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('sends both passwords, then closes and says so', async () => {
    let body: unknown
    server.use(
      http.put(url, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(sessionFixture())
      }),
    )
    await renderWithRouter(
      <>
        <ChangePassword />
        <AppToaster />
      </>,
    )
    await fill('old-password-1', 'new-password-1')

    // The toast and its live region.
    expect(
      await screen.findAllByText('حُفظت كلمة المرور الجديدة'),
    ).not.toHaveLength(0)
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(body).toEqual({
      currentPassword: 'old-password-1',
      newPassword: 'new-password-1',
      client: 'web',
    })
  })

  it('names a wrong current password on its field, until it is typed again', async () => {
    server.use(
      http.put(url, () =>
        HttpResponse.json(errorFixture('auth', 'passwordIncorrect'), {
          status: 422,
        }),
      ),
    )
    await renderWithRouter(<ChangePassword />)
    const user = await fill('wrong', 'new-password-1')

    const current = screen.getByLabelText('كلمة المرور الحالية')
    await waitFor(() =>
      expect(current).toHaveAccessibleDescription(
        'كلمة المرور الحالية غير صحيحة.',
      ),
    )
    await user.type(current, '1')
    expect(current).not.toHaveAccessibleDescription()
  })
})
